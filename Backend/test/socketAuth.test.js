import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET =
  "registration-test-secret-with-at-least-32-bytes";

const {
  authenticateSocketToken,
} = await import("../src/socket/authenticateSocketToken.js");
const {
  chatRoom,
  registerChatSocket,
  TYPING_INACTIVITY_MS,
} = await import("../src/socket/chatSocket.js");
const { createAccessToken } = await import("../src/utils/accessToken.js");
const { default: TripRequest } = await import("../src/models/TripRequest.js");
const { default: User } = await import("../src/models/User.js");

const userAId = new mongoose.Types.ObjectId();
const userBId = new mongoose.Types.ObjectId();
const unrelatedUserId = new mongoose.Types.ObjectId();
const acceptedRequestId = new mongoose.Types.ObjectId();
const pendingRequestId = new mongoose.Types.ObjectId();
const declinedRequestId = new mongoose.Types.ObjectId();
const withdrawnRequestId = new mongoose.Types.ObjectId();

const originalUserFindById = User.findById;
const originalRequestExists = TripRequest.exists;

const requests = [
  {
    _id: acceptedRequestId,
    requester: userAId,
    recipient: userBId,
    status: "accepted",
  },
  {
    _id: pendingRequestId,
    requester: userAId,
    recipient: userBId,
    status: "pending",
  },
  {
    _id: declinedRequestId,
    requester: userAId,
    recipient: userBId,
    status: "declined",
  },
  {
    _id: withdrawnRequestId,
    requester: userAId,
    recipient: userBId,
    status: "withdrawn",
  },
];

function sameId(first, second) {
  return String(first) === String(second);
}

function createFakeIo() {
  return {
    middleware: undefined,
    connectionHandler: undefined,
    use(handler) {
      this.middleware = handler;
    },
    on(event, handler) {
      if (event === "connection") {
        this.connectionHandler = handler;
      }
    },
  };
}

function createFakeSocket(token, id = "test-socket") {
  const handlers = new Map();
  const rooms = new Set();
  const emitted = [];

  return {
    id,
    handshake: { auth: token === undefined ? {} : { token } },
    data: {},
    handlers,
    rooms,
    emitted,
    on(event, handler) {
      handlers.set(event, handler);
    },
    async join(room) {
      rooms.add(room);
    },
    leave(room) {
      rooms.delete(room);
    },
    to(room) {
      return {
        emit(event, payload) {
          emitted.push({ room, event, payload });
        },
      };
    },
  };
}

function runSocketMiddleware(io, socket) {
  return new Promise((resolve) => {
    io.middleware(socket, (error) => resolve(error));
  });
}

function joinConversation(socket, requestId) {
  return new Promise((resolve) => {
    socket.handlers.get("chat:join")(
      { requestId: requestId.toString() },
      resolve
    );
  });
}

function emitWithAcknowledgement(socket, event, payload) {
  return new Promise((resolve) => {
    socket.handlers.get(event)(payload, resolve);
  });
}

before(() => {
  User.findById = (id) => ({
    select() {
      return this;
    },
    lean: async () =>
      sameId(id, userAId) ||
      sameId(id, userBId) ||
      sameId(id, unrelatedUserId)
        ? { _id: new mongoose.Types.ObjectId(String(id)) }
        : null,
  });

  TripRequest.exists = async (filter) =>
    Boolean(
      requests.find(
        (request) =>
          sameId(request._id, filter._id) &&
          request.status === filter.status &&
          filter.$or.some((condition) =>
            Object.entries(condition).every(([key, value]) =>
              sameId(request[key], value)
            )
          )
      )
    );
});

beforeEach(() => {
  process.env.ACCESS_TOKEN_EXPIRY = "15m";
});

after(() => {
  User.findById = originalUserFindById;
  TripRequest.exists = originalRequestExists;
});

test("named socket authentication export exists", () => {
  assert.equal(typeof authenticateSocketToken, "function");
});

test("valid access token authenticates and returns the user ID", async () => {
  const token = createAccessToken(userAId);

  assert.equal(
    await authenticateSocketToken(token),
    userAId.toString()
  );
});

test("missing and invalid tokens are rejected", async () => {
  await assert.rejects(
    authenticateSocketToken(),
    /Authentication required/
  );
  await assert.rejects(
    authenticateSocketToken("not-a-jwt"),
    /Invalid or expired access token/
  );
});

test("expired access token is rejected", async () => {
  const token = jwt.sign(
    { sub: userAId.toString() },
    process.env.ACCESS_TOKEN_SECRET,
    {
      algorithm: "HS256",
      expiresIn: -1,
      issuer: "metrosangam",
      audience: "metrosangam-web",
    }
  );

  await assert.rejects(
    authenticateSocketToken(token),
    /Invalid or expired access token/
  );
});

test("socket connection without authentication is rejected", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });

  const error = await runSocketMiddleware(
    io,
    createFakeSocket()
  );

  assert.equal(error.message, "Authentication required");
});

test("valid authenticated socket connection succeeds", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(createAccessToken(userAId));

  const error = await runSocketMiddleware(io, socket);

  assert.equal(error, undefined);
  assert.equal(socket.data.userId, userAId.toString());
});

test("accepted-trip participant can join the private room", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(createAccessToken(userAId));

  assert.equal(await runSocketMiddleware(io, socket), undefined);
  io.connectionHandler(socket);
  const result = await joinConversation(socket, acceptedRequestId);

  assert.equal(result.success, true);
  assert.equal(socket.rooms.has(chatRoom(acceptedRequestId)), true);
});

test("unrelated user cannot join an accepted conversation", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(
    createAccessToken(unrelatedUserId)
  );

  assert.equal(await runSocketMiddleware(io, socket), undefined);
  io.connectionHandler(socket);
  const result = await joinConversation(socket, acceptedRequestId);

  assert.equal(result.success, false);
  assert.equal(socket.rooms.size, 0);
});

test("non-accepted requests cannot authorize private-room access", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(createAccessToken(userAId));

  assert.equal(await runSocketMiddleware(io, socket), undefined);
  io.connectionHandler(socket);

  for (const requestId of [
    pendingRequestId,
    declinedRequestId,
    withdrawnRequestId,
  ]) {
    const result = await joinConversation(socket, requestId);
    assert.equal(result.success, false);
  }

  assert.equal(socket.rooms.size, 0);
});

test("authorized typing start and stop are relayed without trusting client identity", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(createAccessToken(userAId));

  assert.equal(await runSocketMiddleware(io, socket), undefined);
  io.connectionHandler(socket);
  assert.equal(
    (await joinConversation(socket, acceptedRequestId)).success,
    true
  );

  const started = await emitWithAcknowledgement(
    socket,
    "chat:typing:start",
    {
      requestId: acceptedRequestId.toString(),
      userId: unrelatedUserId.toString(),
    }
  );
  const stopped = await emitWithAcknowledgement(
    socket,
    "chat:typing:stop",
    { requestId: acceptedRequestId.toString() }
  );

  assert.equal(started.success, true);
  assert.equal(stopped.success, true);
  assert.deepEqual(socket.emitted, [
    {
      room: chatRoom(acceptedRequestId),
      event: "chat:typing",
      payload: {
        requestId: acceptedRequestId.toString(),
        userId: userAId.toString(),
        isTyping: true,
      },
    },
    {
      room: chatRoom(acceptedRequestId),
      event: "chat:typing",
      payload: {
        requestId: acceptedRequestId.toString(),
        userId: userAId.toString(),
        isTyping: false,
      },
    },
  ]);
});

test("invalid and unauthorized conversations cannot receive typing events", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(
    createAccessToken(unrelatedUserId)
  );

  assert.equal(await runSocketMiddleware(io, socket), undefined);
  io.connectionHandler(socket);

  const invalid = await emitWithAcknowledgement(
    socket,
    "chat:typing:start",
    { requestId: "not-an-id" }
  );
  const unauthorized = await emitWithAcknowledgement(
    socket,
    "chat:typing:start",
    { requestId: acceptedRequestId.toString() }
  );

  assert.equal(invalid.success, false);
  assert.equal(unauthorized.success, false);
  assert.equal(socket.emitted.length, 0);
});

test("typing activity is rate limited", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(createAccessToken(userAId));

  await runSocketMiddleware(io, socket);
  io.connectionHandler(socket);
  await joinConversation(socket, acceptedRequestId);

  const first = await emitWithAcknowledgement(
    socket,
    "chat:typing:start",
    { requestId: acceptedRequestId.toString() }
  );
  const second = await emitWithAcknowledgement(
    socket,
    "chat:typing:start",
    { requestId: acceptedRequestId.toString() }
  );

  assert.equal(first.success, true);
  assert.equal(second.success, false);
  assert.match(second.message, /rate limited/i);

  await emitWithAcknowledgement(
    socket,
    "chat:typing:stop",
    { requestId: acceptedRequestId.toString() }
  );
});

test("inactivity automatically clears stale typing state", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const socket = createFakeSocket(createAccessToken(userAId));

  await runSocketMiddleware(io, socket);
  io.connectionHandler(socket);
  await joinConversation(socket, acceptedRequestId);
  await emitWithAcknowledgement(
    socket,
    "chat:typing:start",
    { requestId: acceptedRequestId.toString() }
  );

  await new Promise((resolve) =>
    setTimeout(resolve, TYPING_INACTIVITY_MS + 75)
  );

  assert.equal(socket.emitted.at(-1).payload.isTyping, false);
});

test("leaving and disconnecting clear active typing state", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });

  for (const [id, cleanupEvent] of [
    ["leave-socket", "chat:leave"],
    ["disconnect-socket", "disconnecting"],
  ]) {
    const socket = createFakeSocket(
      createAccessToken(userAId),
      id
    );

    await runSocketMiddleware(io, socket);
    io.connectionHandler(socket);
    await joinConversation(socket, acceptedRequestId);
    await emitWithAcknowledgement(
      socket,
      "chat:typing:start",
      { requestId: acceptedRequestId.toString() }
    );

    if (cleanupEvent === "chat:leave") {
      socket.handlers.get(cleanupEvent)({
        requestId: acceptedRequestId.toString(),
      });
    } else {
      socket.handlers.get(cleanupEvent)();
    }

    assert.equal(socket.emitted.at(-1).payload.isTyping, false);
  }
});

test("one browser tab cannot clear another tab's typing state", async () => {
  const io = createFakeIo();
  registerChatSocket(io, {
    authenticateToken: authenticateSocketToken,
  });
  const first = createFakeSocket(
    createAccessToken(userAId),
    "tab-one"
  );
  const second = createFakeSocket(
    createAccessToken(userAId),
    "tab-two"
  );

  for (const socket of [first, second]) {
    await runSocketMiddleware(io, socket);
    io.connectionHandler(socket);
    await joinConversation(socket, acceptedRequestId);
    await emitWithAcknowledgement(
      socket,
      "chat:typing:start",
      { requestId: acceptedRequestId.toString() }
    );
  }

  await emitWithAcknowledgement(
    first,
    "chat:typing:stop",
    { requestId: acceptedRequestId.toString() }
  );
  assert.equal(
    first.emitted.some(
      (event) => event.payload.isTyping === false
    ),
    false
  );

  await emitWithAcknowledgement(
    second,
    "chat:typing:stop",
    { requestId: acceptedRequestId.toString() }
  );
  assert.equal(second.emitted.at(-1).payload.isTyping, false);
});
