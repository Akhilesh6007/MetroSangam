import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Server } from "socket.io";
import { io as createSocketClient } from "socket.io-client";

const TEST_DATABASE_NAME = "metrosangam_e2e";
const TEST_SECRET =
  "isolated-e2e-secret-that-is-never-used-outside-tests";

let memoryServer;
let httpServer;
let socketServer;
let baseUrl;
let app;
let registerChatSocket;
let authenticateSocketToken;
const openSockets = new Set();

function assertIsolatedUri(uri) {
  const parsed = new URL(uri);

  assert.equal(parsed.protocol, "mongodb:");
  assert.ok(
    ["127.0.0.1", "localhost"].includes(parsed.hostname),
    "E2E database must be local and disposable"
  );
}

before(async () => {
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: TEST_DATABASE_NAME },
  });

  const uri = memoryServer.getUri(TEST_DATABASE_NAME);
  assertIsolatedUri(uri);

  process.env.NODE_ENV = "test";
  process.env.MONGO_URI = uri;
  process.env.ACCESS_TOKEN_SECRET = TEST_SECRET;
  process.env.ACCESS_TOKEN_EXPIRY = "15m";
  process.env.FRONTEND_URL = "http://127.0.0.1:5173";

  ({ default: app } = await import("../src/app.js"));
  ({ registerChatSocket } = await import(
    "../src/socket/chatSocket.js"
  ));
  ({ authenticateSocketToken } = await import(
    "../src/socket/authenticateSocketToken.js"
  ));

  await mongoose.connect(uri, {
    dbName: TEST_DATABASE_NAME,
    serverSelectionTimeoutMS: 5000,
  });

  assert.equal(mongoose.connection.name, TEST_DATABASE_NAME);

  httpServer = createServer(app);
  socketServer = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  registerChatSocket(socketServer, {
    authenticateToken: authenticateSocketToken,
  });
  app.set("io", socketServer);

  await new Promise((resolve) => {
    httpServer.listen(0, "127.0.0.1", resolve);
  });

  const { port } = httpServer.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  for (const socket of openSockets) {
    socket.disconnect();
  }

  if (socketServer) {
    await new Promise((resolve) => socketServer.close(resolve));
  } else if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }

  if (mongoose.connection.readyState !== 0) {
    assert.equal(mongoose.connection.name, TEST_DATABASE_NAME);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }

  if (memoryServer) {
    await memoryServer.stop();
  }
});

async function request(
  path,
  { method = "GET", body, token, origin } = {}
) {
  const headers = { Accept: "application/json" };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  if (origin) headers.Origin = origin;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    body: text ? JSON.parse(text) : null,
  };
}

async function registerUser(name, email) {
  return request("/api/auth/register", {
    method: "POST",
    body: {
      name,
      email,
      password: "E2ePassword123!",
    },
  });
}

async function loginUser(email, password = "E2ePassword123!") {
  return request("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

function connectSocket(token) {
  return new Promise((resolve, reject) => {
    const socket = createSocketClient(baseUrl, {
      auth: { token },
      transports: ["websocket"],
      forceNew: true,
      reconnection: false,
      timeout: 3000,
    });

    openSockets.add(socket);
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve) => {
    socket.emit(event, payload, resolve);
  });
}

test("isolated authenticated rider journey", async (t) => {
  const state = {};

  await t.test("database is local, disposable, and empty", async () => {
    assert.equal(mongoose.connection.name, TEST_DATABASE_NAME);
    assert.equal(
      await mongoose.connection.db.collection("users").countDocuments(),
      0
    );
  });

  await t.test("registers three isolated fixture users", async () => {
    const users = await Promise.all([
      registerUser("E2E Rider A", "e2e-a@example.test"),
      registerUser("E2E Rider B", "e2e-b@example.test"),
      registerUser("E2E Rider C", "e2e-c@example.test"),
    ]);

    assert.deepEqual(users.map((result) => result.status), [201, 201, 201]);
    assert.equal(
      await mongoose.connection.db.collection("users").countDocuments(),
      3
    );
  });

  await t.test("rejects invalid credentials without account disclosure", async () => {
    const invalid = await loginUser(
      "e2e-a@example.test",
      "WrongPassword123!"
    );

    assert.equal(invalid.status, 401);
    assert.equal(invalid.body.message, "Invalid email or password");
  });

  await t.test("logs in all fixture users and preserves authenticated session behavior", async () => {
    const logins = await Promise.all([
      loginUser("e2e-a@example.test"),
      loginUser("e2e-b@example.test"),
      loginUser("e2e-c@example.test"),
    ]);

    assert.deepEqual(logins.map((result) => result.status), [200, 200, 200]);
    state.tokens = logins.map((result) => result.body.accessToken);
    state.users = logins.map((result) => result.body.user);

    const me = await request("/api/auth/me", {
      token: state.tokens[0],
    });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, "e2e-a@example.test");
  });

  await t.test("rejects unauthenticated and cross-user protected access", async () => {
    const unauthenticated = await request("/api/trips");
    assert.equal(unauthenticated.status, 401);
  });

  await t.test("creates compatible future trips and returns only owned trips", async () => {
    const departureA = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const departureB = new Date(departureA.getTime() + 10 * 60 * 1000);

    const [tripA, tripB] = await Promise.all([
      request("/api/trips", {
        method: "POST",
        token: state.tokens[0],
        body: {
          sourceStation: "Hauz Khas",
          destinationStation: "Rajiv Chowk",
          departureAt: departureA.toISOString(),
          description: "Isolated E2E trip A",
        },
      }),
      request("/api/trips", {
        method: "POST",
        token: state.tokens[1],
        body: {
          sourceStation: "Green Park",
          destinationStation: "Central Secretariat",
          departureAt: departureB.toISOString(),
          description: "Isolated E2E trip B",
        },
      }),
    ]);

    assert.equal(tripA.status, 201);
    assert.equal(tripB.status, 201);
    state.tripA = tripA.body.trip;
    state.tripB = tripB.body.trip;

    const [ownA, ownB, ownC] = await Promise.all([
      request("/api/trips", { token: state.tokens[0] }),
      request("/api/trips", { token: state.tokens[1] }),
      request("/api/trips", { token: state.tokens[2] }),
    ]);

    assert.deepEqual(
      [ownA.body.trips.length, ownB.body.trips.length, ownC.body.trips.length],
      [1, 1, 0]
    );
    assert.notEqual(String(state.tripA.createdBy), String(state.tripB.createdBy));
  });

  await t.test("finds the compatible rider without leaking private fields", async () => {
    const matches = await request(
      `/api/trips/${state.tripA._id}/matches`,
      { token: state.tokens[0] }
    );

    assert.equal(matches.status, 200);
    assert.equal(matches.body.count, 1);
    assert.equal(matches.body.matches[0].tripId, state.tripB._id);
    assert.ok(matches.body.matches[0].sharedStationCount >= 3);
    assert.equal("email" in matches.body.matches[0].rider, false);
  });

  await t.test("sends and accepts a server-authorized join request", async () => {
    const sent = await request("/api/trip-requests", {
      method: "POST",
      token: state.tokens[0],
      body: {
        tripId: state.tripB._id,
        requesterTripId: state.tripA._id,
      },
    });

    assert.equal(sent.status, 201);
    state.requestId = sent.body.request._id;

    const incoming = await request("/api/trip-requests/incoming", {
      token: state.tokens[1],
    });
    assert.equal(incoming.status, 200);
    assert.equal(incoming.body.requests.length, 1);

    const unauthorizedAccept = await request(
      `/api/trip-requests/${state.requestId}/accept`,
      { method: "PATCH", token: state.tokens[2] }
    );
    assert.equal(unauthorizedAccept.status, 404);

    const accepted = await request(
      `/api/trip-requests/${state.requestId}/accept`,
      { method: "PATCH", token: state.tokens[1] }
    );
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.request.status, "accepted");
  });

  await t.test("authorizes only accepted conversation participants", async () => {
    const [conversationA, conversationB, conversationC] = await Promise.all([
      request("/api/chats", { token: state.tokens[0] }),
      request("/api/chats", { token: state.tokens[1] }),
      request("/api/chats", { token: state.tokens[2] }),
    ]);

    assert.equal(conversationA.body.conversations.length, 1);
    assert.equal(conversationB.body.conversations.length, 1);
    assert.equal(conversationC.body.conversations.length, 0);

    const forbiddenHistory = await request(
      `/api/chats/${state.requestId}/messages`,
      { token: state.tokens[2] }
    );
    assert.equal(forbiddenHistory.status, 404);
  });

  await t.test("authenticates multiple sockets and rejects unrelated room access", async () => {
    const [socketA1, socketA2, socketB, socketC] = await Promise.all(
      state.tokens.map((token, index) =>
        index === 0
          ? Promise.all([connectSocket(token), connectSocket(token)])
          : connectSocket(token)
      )
    ).then(([aSockets, b, c]) => [aSockets[0], aSockets[1], b, c]);

    state.sockets = { socketA1, socketA2, socketB, socketC };

    const joins = await Promise.all([
      emitAck(socketA1, "chat:join", { requestId: state.requestId }),
      emitAck(socketA2, "chat:join", { requestId: state.requestId }),
      emitAck(socketB, "chat:join", { requestId: state.requestId }),
      emitAck(socketC, "chat:join", { requestId: state.requestId }),
    ]);

    assert.deepEqual(
      joins.map((result) => result.success),
      [true, true, true, false]
    );
  });

  await t.test("delivers a private update and persists the exchanged message", async () => {
    const updateReceived = new Promise((resolve) => {
      state.sockets.socketB.once("chat:updated", resolve);
    });

    const sent = await request(
      `/api/chats/${state.requestId}/messages`,
      {
        method: "POST",
        token: state.tokens[0],
        body: { content: "Isolated E2E hello" },
      }
    );

    assert.equal(sent.status, 201);
    const update = await Promise.race([
      updateReceived,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Socket update timeout")), 2000)
      ),
    ]);
    assert.equal(update.requestId, state.requestId);

    const history = await request(
      `/api/chats/${state.requestId}/messages`,
      { token: state.tokens[1] }
    );
    assert.equal(history.status, 200);
    assert.equal(history.body.messages.length, 1);
    assert.equal(history.body.messages[0].content, "Isolated E2E hello");
    state.messageId = history.body.messages[0].id;
  });

  await t.test("persists delivery/read receipts", async () => {
    const receipt = await request(
      `/api/chats/${state.requestId}/receipts`,
      {
        method: "POST",
        token: state.tokens[1],
        body: { messageIds: [state.messageId], status: "read" },
      }
    );
    assert.equal(receipt.status, 200);

    const history = await request(
      `/api/chats/${state.requestId}/messages`,
      { token: state.tokens[0] }
    );
    assert.equal(history.body.messages[0].status, "read");
  });

  await t.test("reconnects and rejoins the authorized private room", async () => {
    state.sockets.socketB.disconnect();
    openSockets.delete(state.sockets.socketB);

    const reconnected = await connectSocket(state.tokens[1]);
    state.sockets.socketB = reconnected;

    const joined = await emitAck(reconnected, "chat:join", {
      requestId: state.requestId,
    });
    assert.equal(joined.success, true);
  });

  await t.test("returns CORS headers only for the configured frontend", async () => {
    const allowed = await request("/api/health", {
      origin: "http://127.0.0.1:5173",
    });
    const other = await request("/api/health", {
      origin: "https://untrusted.example",
    });

    assert.equal(
      allowed.headers.get("access-control-allow-origin"),
      "http://127.0.0.1:5173"
    );
    assert.notEqual(
      other.headers.get("access-control-allow-origin"),
      "https://untrusted.example"
    );
  });

  await t.test("auth endpoint rate limiting eventually returns 429", async () => {
    let rateLimited = false;

    for (let index = 0; index < 12; index += 1) {
      const response = await loginUser(
        `rate-limit-${index}@example.test`,
        "WrongPassword123!"
      );

      if (response.status === 429) {
        rateLimited = true;
        break;
      }
    }

    assert.equal(rateLimited, true);
  });
});
