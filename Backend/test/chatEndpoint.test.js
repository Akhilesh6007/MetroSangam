import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET =
  "registration-test-secret-with-at-least-32-bytes";

const { default: app } = await import("../src/app.js");
const { default: Message } = await import("../src/models/Message.js");
const { default: TripRequest } = await import("../src/models/TripRequest.js");
const { default: User } = await import("../src/models/User.js");
const { createAccessToken } = await import("../src/utils/accessToken.js");

const requesterId = new mongoose.Types.ObjectId();
const recipientId = new mongoose.Types.ObjectId();
const unrelatedId = new mongoose.Types.ObjectId();
const acceptedRequestId = new mongoose.Types.ObjectId();
const pendingRequestId = new mongoose.Types.ObjectId();
const declinedRequestId = new mongoose.Types.ObjectId();
const withdrawnRequestId = new mongoose.Types.ObjectId();
const tripId = new mongoose.Types.ObjectId();

const tokens = {
  requester: createAccessToken(requesterId),
  recipient: createAccessToken(recipientId),
  unrelated: createAccessToken(unrelatedId),
};

const users = new Map([
  [requesterId.toString(), {
    _id: requesterId,
    name: "Requesting Rider",
    verificationStatus: "unverified",
    email: "requester-private@example.com",
    passwordHash: "requester-private-hash",
  }],
  [recipientId.toString(), {
    _id: recipientId,
    name: "Trip Owner",
    verificationStatus: "verified",
    email: "recipient-private@example.com",
    passwordHash: "recipient-private-hash",
  }],
  [unrelatedId.toString(), {
    _id: unrelatedId,
    name: "Unrelated Rider",
    verificationStatus: "unverified",
    email: "unrelated-private@example.com",
    passwordHash: "unrelated-private-hash",
  }],
]);

const originalUserFindById = User.findById;
const originalRequestFind = TripRequest.find;
const originalRequestFindOne = TripRequest.findOne;
const originalRequestCountDocuments = TripRequest.countDocuments;
const originalMessageFind = Message.find;
const originalMessageFindOne = Message.findOne;
const originalMessageCountDocuments = Message.countDocuments;
const originalMessageCreate = Message.create;
const originalMessageUpdateMany = Message.updateMany;
const originalIo = app.get("io");

let tripRequests;
let messages;
let messageCreateError;
let notifications;
let server;
let baseUrl;

function sameId(first, second) {
  return String(first) === String(second);
}

function matchesRequestFilter(request, filter) {
  if (filter._id && !sameId(request._id, filter._id)) {
    return false;
  }

  if (filter.status && request.status !== filter.status) {
    return false;
  }

  if (filter.$or) {
    return filter.$or.some((condition) =>
      Object.entries(condition).every(([key, value]) =>
        sameId(request[key], value)
      )
    );
  }

  return true;
}

function matchesMessageFilter(message, filter) {
  if (
    filter.tripRequest &&
    !sameId(message.tripRequest, filter.tripRequest)
  ) {
    return false;
  }

  if (
    filter._id?.$in &&
    !filter._id.$in.some((id) => sameId(message._id, id))
  ) {
    return false;
  }

  if (
    filter.sender?.$ne &&
    sameId(message.sender, filter.sender.$ne)
  ) {
    return false;
  }

  for (const field of ["deliveredAt", "readAt"]) {
    if (
      Object.hasOwn(filter, field) &&
      filter[field] === null &&
      message[field] != null
    ) {
      return false;
    }
  }

  return true;
}

function populatedRequest(request) {
  const requester = users.get(String(request.requester));
  const recipient = users.get(String(request.recipient));

  return {
    ...request,
    requester: {
      _id: requester._id,
      name: requester.name,
      verificationStatus: requester.verificationStatus,
    },
    recipient: {
      _id: recipient._id,
      name: recipient.name,
      verificationStatus: recipient.verificationStatus,
    },
    trip: {
      _id: tripId,
      sourceStation: "Green Park",
      destinationStation: "Patel Chowk",
      departureAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
      metroLines: ["Yellow Line"],
    },
  };
}

function messageQuery(initialResults) {
  let results = [...initialResults];
  let offset = 0;
  let maximum = results.length;

  return {
    select() {
      return this;
    },
    sort() {
      results.sort(
        (a, b) => b.createdAt - a.createdAt ||
          b._id.toString().localeCompare(a._id.toString())
      );
      return this;
    },
    skip(value) {
      offset = value;
      return this;
    },
    limit(value) {
      maximum = value;
      return this;
    },
    async lean() {
      return results.slice(offset, offset + maximum).map((item) => ({
        ...item,
      }));
    },
  };
}

before(async () => {
  User.findById = (id) => ({
    select: async () => users.get(String(id)) || null,
  });

  TripRequest.find = (filter) => {
    let results = tripRequests.filter((request) =>
      matchesRequestFilter(request, filter)
    );
    let offset = 0;
    let maximum = results.length;

    return {
      select() {
        return this;
      },
      sort() {
        results.sort((a, b) => b.updatedAt - a.updatedAt);
        return this;
      },
      skip(value) {
        offset = value;
        return this;
      },
      limit(value) {
        maximum = value;
        return this;
      },
      populate() {
        return this;
      },
      async lean() {
        return results
          .slice(offset, offset + maximum)
          .map(populatedRequest);
      },
    };
  };

  TripRequest.findOne = (filter) => ({
    select() {
      return this;
    },
    lean: async () => {
      const request = tripRequests.find((item) =>
        matchesRequestFilter(item, filter)
      );

      return request ? { ...request } : null;
    },
  });

  TripRequest.countDocuments = async (filter) =>
    tripRequests.filter((request) =>
      matchesRequestFilter(request, filter)
    ).length;

  Message.find = (filter) =>
    messageQuery(
      messages.filter((message) =>
        matchesMessageFilter(message, filter)
      )
    );

  Message.findOne = (filter) => {
    const query = messageQuery(
      messages.filter((message) =>
        matchesMessageFilter(message, filter)
      )
    );

    return {
      select() {
        return this;
      },
      sort() {
        query.sort();
        return this;
      },
      async lean() {
        return (await query.lean())[0] || null;
      },
    };
  };

  Message.countDocuments = async (filter) =>
    messages.filter((message) =>
      sameId(message.tripRequest, filter.tripRequest)
    ).length;

  Message.create = async (messageData) => {
    if (messageCreateError) {
      throw new Error("Simulated message persistence failure");
    }

    const message = {
      _id: new mongoose.Types.ObjectId(),
      ...messageData,
      createdAt: new Date(),
      deliveredAt: null,
      readAt: null,
    };
    messages.push(message);
    return message;
  };

  Message.updateMany = async (filter, update) => {
    let modifiedCount = 0;

    for (const message of messages) {
      if (!matchesMessageFilter(message, filter)) continue;

      const values = Array.isArray(update)
        ? update[0].$set
        : update.$set;

      for (const [field, value] of Object.entries(values)) {
        if (value?.$ifNull) {
          if (message[field] == null) {
            message[field] = value.$ifNull[1];
          }
        } else {
          message[field] = value;
        }
      }

      modifiedCount += 1;
    }

    return { acknowledged: true, modifiedCount };
  };

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

beforeEach(() => {
  const createdAt = new Date(Date.now() - 60 * 1000);

  tripRequests = [
    {
      _id: acceptedRequestId,
      trip: tripId,
      requester: requesterId,
      recipient: recipientId,
      status: "accepted",
      createdAt,
      updatedAt: createdAt,
    },
    {
      _id: pendingRequestId,
      trip: tripId,
      requester: requesterId,
      recipient: recipientId,
      status: "pending",
      createdAt,
      updatedAt: createdAt,
    },
    {
      _id: declinedRequestId,
      trip: tripId,
      requester: requesterId,
      recipient: recipientId,
      status: "declined",
      createdAt,
      updatedAt: createdAt,
    },
    {
      _id: withdrawnRequestId,
      trip: tripId,
      requester: requesterId,
      recipient: recipientId,
      status: "withdrawn",
      createdAt,
      updatedAt: createdAt,
    },
  ];
  messages = [];
  messageCreateError = false;
  notifications = [];

  app.set("io", {
    to(room) {
      return {
        emit(event, payload) {
          notifications.push({ room, event, payload });
        },
      };
    },
  });
});

after(async () => {
  User.findById = originalUserFindById;
  TripRequest.find = originalRequestFind;
  TripRequest.findOne = originalRequestFindOne;
  TripRequest.countDocuments = originalRequestCountDocuments;
  Message.find = originalMessageFind;
  Message.findOne = originalMessageFindOne;
  Message.countDocuments = originalMessageCountDocuments;
  Message.create = originalMessageCreate;
  Message.updateMany = originalMessageUpdateMany;
  app.set("io", originalIo);

  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function api(path, token, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

function sendMessage(token, requestId, body) {
  return api(`/api/chats/${requestId}/messages`, token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function updateReceipts(token, requestId, body) {
  return api(`/api/chats/${requestId}/receipts`, token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("accepted conversation is visible to requester and recipient", async () => {
  const [requester, recipient] = await Promise.all([
    api("/api/chats", tokens.requester),
    api("/api/chats", tokens.recipient),
  ]);

  assert.equal(requester.status, 200);
  assert.equal(recipient.status, 200);
  assert.equal(requester.body.conversations[0].requestId, acceptedRequestId.toString());
  assert.equal(recipient.body.conversations[0].requestId, acceptedRequestId.toString());
});

test("an unrelated user receives an empty conversation list", async () => {
  const result = await api("/api/chats", tokens.unrelated);

  assert.equal(result.status, 200);
  assert.equal(result.body.count, 0);
  assert.deepEqual(result.body.conversations, []);
});

test("missing JWT returns HTTP 401", async () => {
  const result = await api("/api/chats", null);

  assert.equal(result.status, 401);
});

test("unrelated users cannot read or send conversation messages", async () => {
  const read = await api(
    `/api/chats/${acceptedRequestId}/messages`,
    tokens.unrelated
  );
  const send = await sendMessage(
    tokens.unrelated,
    acceptedRequestId,
    { content: "Unauthorized" }
  );

  assert.equal(read.status, 404);
  assert.equal(send.status, 404);
  assert.equal(messages.length, 0);
  assert.equal(notifications.length, 0);
});

test("pending and declined requests do not authorize chat", async () => {
  const pending = await api(
    `/api/chats/${pendingRequestId}/messages`,
    tokens.requester
  );
  const declined = await api(
    `/api/chats/${declinedRequestId}/messages`,
    tokens.recipient
  );

  assert.equal(pending.status, 404);
  assert.equal(declined.status, 404);
});

test("message creation persists content and ignores spoofed sender", async () => {
  const result = await sendMessage(tokens.requester, acceptedRequestId, {
    content: "  Hi! Are we still meeting near Gate 2?  ",
    sender: unrelatedId.toString(),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.data.senderId, requesterId.toString());
  assert.equal(result.body.data.content, "Hi! Are we still meeting near Gate 2?");
  assert.equal(messages.length, 1);
  assert.equal(messages[0].sender.toString(), requesterId.toString());
  assert.equal(messages[0].createdAt instanceof Date, true);
  assert.equal(result.body.data.status, "sent");
  assert.equal(result.body.data.deliveredAt, null);
  assert.equal(result.body.data.readAt, null);
});

test("successful persistence emits one room-targeted update", async () => {
  const result = await sendMessage(tokens.requester, acceptedRequestId, {
    content: "Notify the other participant",
  });

  assert.equal(result.status, 201);
  assert.deepEqual(notifications, [
    {
      room: `chat:${acceptedRequestId}`,
      event: "chat:updated",
      payload: {
        requestId: acceptedRequestId.toString(),
      },
    },
  ]);
  assert.equal(
    JSON.stringify(notifications).includes("Notify the other participant"),
    false
  );
});

test("failed persistence emits no notification", async () => {
  messageCreateError = true;

  const result = await sendMessage(tokens.requester, acceptedRequestId, {
    content: "This message must fail",
  });

  assert.equal(result.status, 500);
  assert.equal(messages.length, 0);
  assert.equal(notifications.length, 0);
});

test("both participants can exchange and retrieve persistent messages", async () => {
  const first = await sendMessage(tokens.requester, acceptedRequestId, {
    content: "First message",
  });
  await new Promise((resolve) => setTimeout(resolve, 2));
  const second = await sendMessage(tokens.recipient, acceptedRequestId, {
    content: "Reply message",
  });
  const recipientHistory = await api(
    `/api/chats/${acceptedRequestId}/messages`,
    tokens.recipient
  );
  const requesterHistory = await api(
    `/api/chats/${acceptedRequestId}/messages`,
    tokens.requester
  );

  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.equal(recipientHistory.status, 200);
  assert.equal(requesterHistory.status, 200);
  assert.deepEqual(
    requesterHistory.body.messages.map((message) => message.content),
    ["Reply message", "First message"]
  );
  assert.equal(recipientHistory.body.messages.length, 2);
});

test("invalid IDs and invalid message content return HTTP 400", async () => {
  const invalidId = await api(
    "/api/chats/not-an-id/messages",
    tokens.requester
  );
  const empty = await sendMessage(tokens.requester, acceptedRequestId, {
    content: "   ",
  });
  const tooLong = await sendMessage(tokens.requester, acceptedRequestId, {
    content: "a".repeat(2001),
  });

  assert.equal(invalidId.status, 400);
  assert.equal(empty.status, 400);
  assert.equal(tooLong.status, 400);
});

test("message pagination is bounded and returns the requested page", async () => {
  for (const content of ["One", "Two", "Three"]) {
    await sendMessage(tokens.requester, acceptedRequestId, { content });
    await new Promise((resolve) => setTimeout(resolve, 2));
  }

  const page = await api(
    `/api/chats/${acceptedRequestId}/messages?page=2&limit=1`,
    tokens.requester
  );
  const invalid = await api(
    `/api/chats/${acceptedRequestId}/messages?page=1&limit=51`,
    tokens.requester
  );

  assert.equal(page.status, 200);
  assert.equal(page.body.messages[0].content, "Two");
  assert.equal(page.body.pagination.total, 3);
  assert.equal(page.body.pagination.totalPages, 3);
  assert.equal(invalid.status, 400);
});

test("conversation responses do not expose private profile fields", async () => {
  const result = await api("/api/chats", tokens.requester);
  const serialized = JSON.stringify(result.body);

  assert.equal(result.status, 200);
  assert.equal(serialized.includes("private@example.com"), false);
  assert.equal(serialized.includes("private-hash"), false);
  assert.equal(serialized.includes("passwordHash"), false);
  assert.equal(serialized.includes("email"), false);
});

test("recipient marks an incoming message delivered and history persists it", async () => {
  const sent = await sendMessage(
    tokens.requester,
    acceptedRequestId,
    { content: "Delivery receipt test" }
  );
  notifications = [];

  const receipt = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    {
      messageIds: [sent.body.data.id],
      status: "delivered",
    }
  );
  const history = await api(
    `/api/chats/${acceptedRequestId}/messages`,
    tokens.requester
  );

  assert.equal(receipt.status, 200);
  assert.equal(receipt.body.receipts[0].status, "delivered");
  assert.ok(receipt.body.receipts[0].deliveredAt);
  assert.equal(receipt.body.receipts[0].readAt, null);
  assert.equal(history.body.messages[0].status, "delivered");
  assert.ok(history.body.messages[0].deliveredAt);
  assert.deepEqual(notifications.map(({ room, event }) => ({ room, event })), [
    {
      room: `chat:${acceptedRequestId}`,
      event: "chat:receipt:updated",
    },
  ]);
  assert.equal(JSON.stringify(notifications).includes("Delivery receipt test"), false);
});

test("read implies delivered and duplicate or older acknowledgements cannot regress it", async () => {
  const sent = await sendMessage(
    tokens.requester,
    acceptedRequestId,
    { content: "Read receipt test" }
  );
  const body = { messageIds: [sent.body.data.id], status: "read" };

  const first = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    body
  );
  const firstReceipt = first.body.receipts[0];
  const duplicate = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    body
  );
  const older = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    { ...body, status: "delivered" }
  );

  assert.equal(first.status, 200);
  assert.equal(firstReceipt.status, "read");
  assert.ok(firstReceipt.deliveredAt);
  assert.ok(firstReceipt.readAt);
  assert.equal(
    duplicate.body.receipts[0].readAt,
    firstReceipt.readAt
  );
  assert.equal(older.body.receipts[0].status, "read");
  assert.equal(older.body.receipts[0].readAt, firstReceipt.readAt);
  assert.equal(messages[0].readAt.toISOString(), firstReceipt.readAt);
});

test("sender and unrelated users cannot acknowledge message receipts", async () => {
  const sent = await sendMessage(
    tokens.requester,
    acceptedRequestId,
    { content: "Recipient-only receipt" }
  );
  const body = {
    messageIds: [sent.body.data.id],
    status: "delivered",
  };
  notifications = [];

  const sender = await updateReceipts(
    tokens.requester,
    acceptedRequestId,
    body
  );
  const unrelated = await updateReceipts(
    tokens.unrelated,
    acceptedRequestId,
    body
  );

  assert.equal(sender.status, 403);
  assert.equal(unrelated.status, 404);
  assert.equal(messages[0].deliveredAt, null);
  assert.equal(messages[0].readAt, null);
  assert.deepEqual(notifications, []);
});

test("inactive conversations cannot authorize receipt updates", async () => {
  const messageId = new mongoose.Types.ObjectId();
  const body = {
    messageIds: [messageId.toString()],
    status: "delivered",
  };

  const pending = await updateReceipts(
    tokens.recipient,
    pendingRequestId,
    body
  );
  const declined = await updateReceipts(
    tokens.recipient,
    declinedRequestId,
    body
  );
  const withdrawn = await updateReceipts(
    tokens.recipient,
    withdrawnRequestId,
    body
  );

  assert.equal(pending.status, 404);
  assert.equal(declined.status, 404);
  assert.equal(withdrawn.status, 404);
});

test("receipt validation rejects malformed, oversized, and cross-conversation IDs", async () => {
  const sent = await sendMessage(
    tokens.requester,
    acceptedRequestId,
    { content: "Receipt validation" }
  );
  const foreignId = new mongoose.Types.ObjectId();
  messages.push({
    _id: foreignId,
    tripRequest: pendingRequestId,
    sender: requesterId,
    content: "Different conversation",
    createdAt: new Date(),
    deliveredAt: null,
    readAt: null,
  });

  const malformed = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    { messageIds: ["invalid"], status: "delivered" }
  );
  const invalidStatus = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    { messageIds: [sent.body.data.id], status: "seen" }
  );
  const oversized = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    {
      messageIds: Array.from(
        { length: 51 },
        () => new mongoose.Types.ObjectId().toString()
      ),
      status: "delivered",
    }
  );
  const crossConversation = await updateReceipts(
    tokens.recipient,
    acceptedRequestId,
    {
      messageIds: [sent.body.data.id, foreignId.toString()],
      status: "delivered",
    }
  );

  assert.equal(malformed.status, 400);
  assert.equal(invalidStatus.status, 400);
  assert.equal(oversized.status, 400);
  assert.equal(crossConversation.status, 404);
  assert.equal(messages[0].deliveredAt, null);
});
