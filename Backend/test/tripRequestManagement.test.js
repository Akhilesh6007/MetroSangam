import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET =
  "registration-test-secret-with-at-least-32-bytes";

const { default: app } = await import("../src/app.js");
const { default: Trip } = await import("../src/models/Trip.js");
const { default: TripRequest } = await import("../src/models/TripRequest.js");
const { default: User } = await import("../src/models/User.js");
const { createAccessToken } = await import("../src/utils/accessToken.js");

const requesterId = new mongoose.Types.ObjectId();
const recipientId = new mongoose.Types.ObjectId();
const otherUserId = new mongoose.Types.ObjectId();
const requesterTripId = new mongoose.Types.ObjectId();
const targetTripId = new mongoose.Types.ObjectId();
const requestId = new mongoose.Types.ObjectId();
const isolatedRequestId = new mongoose.Types.ObjectId();

const tokens = {
  requester: createAccessToken(requesterId),
  recipient: createAccessToken(recipientId),
  other: createAccessToken(otherUserId),
};

const route = [
  "Hauz Khas",
  "Green Park",
  "AIIMS",
  "INA",
  "Jor Bagh",
  "Lok Kalyan Marg",
  "Udyog Bhawan",
  "Central Secretariat",
  "Patel Chowk",
  "Rajiv Chowk",
];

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
  [otherUserId.toString(), {
    _id: otherUserId,
    name: "Other Rider",
    verificationStatus: "unverified",
    email: "other-private@example.com",
    passwordHash: "other-private-hash",
  }],
]);

const originalTripFindOne = Trip.findOne;
const originalRequestFind = TripRequest.find;
const originalRequestFindOne = TripRequest.findOne;
const originalRequestFindOneAndUpdate = TripRequest.findOneAndUpdate;
const originalRequestCountDocuments = TripRequest.countDocuments;
const originalRequestExists = TripRequest.exists;
const originalUserFindById = User.findById;

let trips;
let requests;
let server;
let baseUrl;

function sameId(first, second) {
  return String(first) === String(second);
}

function matchesFilter(item, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === "departureAt") {
      return item.departureAt > value.$gt;
    }

    return sameId(item[key], value);
  });
}

function publicUser(id) {
  const user = users.get(String(id));

  return user
    ? {
        _id: user._id,
        name: user.name,
        verificationStatus: user.verificationStatus,
      }
    : null;
}

function publicTrip(id) {
  const trip = trips.find((item) => sameId(item._id, id));

  return trip
    ? {
        _id: trip._id,
        sourceStation: trip.sourceStation,
        destinationStation: trip.destinationStation,
        departureAt: trip.departureAt,
        metroLines: trip.metroLines,
        status: trip.status,
      }
    : null;
}

before(() => {
  User.findById = (id) => ({
    select: async () => users.get(String(id)) || null,
  });

  Trip.findOne = (filter) => ({
    lean: async () =>
      trips.find((trip) => matchesFilter(trip, filter)) || null,
  });

  TripRequest.find = (filter) => {
    let results = requests.filter((request) =>
      matchesFilter(request, filter)
    );
    let offset = 0;
    let maximum = results.length;
    const populatePaths = new Set();

    const query = {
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
      populate(path) {
        populatePaths.add(path);
        return this;
      },
      async lean() {
        return results.slice(offset, offset + maximum).map((request) => ({
          _id: request._id,
          trip: populatePaths.has("trip")
            ? publicTrip(request.trip)
            : request.trip,
          requesterTrip: populatePaths.has("requesterTrip")
            ? publicTrip(request.requesterTrip)
            : request.requesterTrip,
          requester: populatePaths.has("requester")
            ? publicUser(request.requester)
            : request.requester,
          recipient: populatePaths.has("recipient")
            ? publicUser(request.recipient)
            : request.recipient,
          status: request.status,
          createdAt: request.createdAt,
          updatedAt: request.updatedAt,
        }));
      },
    };

    return query;
  };

  TripRequest.countDocuments = async (filter) =>
    requests.filter((request) => matchesFilter(request, filter)).length;

  TripRequest.findOne = (filter) => ({
    lean: async () =>
      requests.find((request) => matchesFilter(request, filter)) || null,
  });

  TripRequest.findOneAndUpdate = (filter, update) => {
    const request = requests.find((item) => matchesFilter(item, filter));
    let updated = null;

    if (request) {
      Object.assign(request, update.$set, { updatedAt: new Date() });
      updated = { ...request };
    }

    return {
      select: async () => updated,
    };
  };

  TripRequest.exists = async (filter) =>
    Boolean(requests.find((request) => matchesFilter(request, filter)));

  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

beforeEach(() => {
  const departure = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const createdAt = new Date(Date.now() - 60 * 1000);

  trips = [
    {
      _id: requesterTripId,
      createdBy: requesterId,
      sourceStation: "Hauz Khas",
      destinationStation: "Rajiv Chowk",
      routeStations: route,
      metroLines: ["Yellow Line"],
      departureAt: departure,
      status: "scheduled",
    },
    {
      _id: targetTripId,
      createdBy: recipientId,
      sourceStation: "Green Park",
      destinationStation: "Patel Chowk",
      routeStations: route.slice(1, 9),
      metroLines: ["Yellow Line"],
      departureAt: new Date(departure.getTime() + 10 * 60 * 1000),
      status: "scheduled",
    },
  ];

  requests = [
    {
      _id: requestId,
      trip: targetTripId,
      requesterTrip: requesterTripId,
      requester: requesterId,
      recipient: recipientId,
      status: "pending",
      createdAt,
      updatedAt: createdAt,
    },
    {
      _id: isolatedRequestId,
      trip: targetTripId,
      requesterTrip: requesterTripId,
      requester: otherUserId,
      recipient: otherUserId,
      status: "pending",
      createdAt: new Date(createdAt.getTime() + 1000),
      updatedAt: createdAt,
    },
  ];
});

after(async () => {
  Trip.findOne = originalTripFindOne;
  TripRequest.find = originalRequestFind;
  TripRequest.findOne = originalRequestFindOne;
  TripRequest.findOneAndUpdate = originalRequestFindOneAndUpdate;
  TripRequest.countDocuments = originalRequestCountDocuments;
  TripRequest.exists = originalRequestExists;
  User.findById = originalUserFindById;

  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function api(path, token, method = "GET") {
  const headers = token
    ? { Authorization: `Bearer ${token}` }
    : {};
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

test("returns only incoming requests for the authenticated recipient", async () => {
  const result = await api(
    "/api/trip-requests/incoming?page=1&limit=10",
    tokens.recipient
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.requests.length, 1);
  assert.equal(result.body.requests[0]._id, requestId.toString());
  assert.equal(result.body.pagination.total, 1);
});

test("returns only sent requests for the authenticated requester", async () => {
  const result = await api(
    "/api/trip-requests/sent?page=1&limit=10",
    tokens.requester
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.requests.length, 1);
  assert.equal(result.body.requests[0]._id, requestId.toString());
});

test("recipient accepts a pending request", async () => {
  const result = await api(
    `/api/trip-requests/${requestId}/accept`,
    tokens.recipient,
    "PATCH"
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.request.status, "accepted");
  assert.equal(requests[0].status, "accepted");
});

test("recipient declines a pending request", async () => {
  const result = await api(
    `/api/trip-requests/${requestId}/decline`,
    tokens.recipient,
    "PATCH"
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.request.status, "declined");
});

test("requester withdraws a pending request", async () => {
  const result = await api(
    `/api/trip-requests/${requestId}/withdraw`,
    tokens.requester,
    "PATCH"
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.request.status, "withdrawn");
});

test("missing JWT returns HTTP 401", async () => {
  const result = await api("/api/trip-requests/incoming", null);

  assert.equal(result.status, 401);
});

test("another user cannot accept a request", async () => {
  const result = await api(
    `/api/trip-requests/${requestId}/accept`,
    tokens.other,
    "PATCH"
  );

  assert.equal(result.status, 404);
  assert.equal(requests[0].status, "pending");
});

test("another user cannot withdraw a request", async () => {
  const result = await api(
    `/api/trip-requests/${requestId}/withdraw`,
    tokens.other,
    "PATCH"
  );

  assert.equal(result.status, 404);
  assert.equal(requests[0].status, "pending");
});

test("already processed requests cannot transition again", async () => {
  requests[0].status = "accepted";

  const result = await api(
    `/api/trip-requests/${requestId}/decline`,
    tokens.recipient,
    "PATCH"
  );

  assert.equal(result.status, 409);
  assert.equal(requests[0].status, "accepted");
});

test("rejects invalid and nonexistent request IDs", async () => {
  const invalid = await api(
    "/api/trip-requests/not-an-id/accept",
    tokens.recipient,
    "PATCH"
  );
  const missing = await api(
    `/api/trip-requests/${new mongoose.Types.ObjectId()}/accept`,
    tokens.recipient,
    "PATCH"
  );

  assert.equal(invalid.status, 400);
  assert.equal(missing.status, 404);
});

test("only one concurrent conflicting transition succeeds", async () => {
  const [accept, decline] = await Promise.all([
    api(
      `/api/trip-requests/${requestId}/accept`,
      tokens.recipient,
      "PATCH"
    ),
    api(
      `/api/trip-requests/${requestId}/decline`,
      tokens.recipient,
      "PATCH"
    ),
  ]);

  assert.deepEqual(
    [accept.status, decline.status].sort(),
    [200, 409]
  );
  assert.ok(["accepted", "declined"].includes(requests[0].status));
});

test("list responses isolate request data and exclude private fields", async () => {
  const incoming = await api(
    "/api/trip-requests/incoming",
    tokens.recipient
  );
  const serialized = JSON.stringify(incoming.body);

  assert.equal(incoming.status, 200);
  assert.equal(incoming.body.requests.length, 1);
  assert.equal(serialized.includes("private@example.com"), false);
  assert.equal(serialized.includes("private-hash"), false);
  assert.equal(serialized.includes("passwordHash"), false);
  assert.equal(serialized.includes("email"), false);
});

test("accept rejects cancelled or expired trips", async () => {
  trips[0].status = "cancelled";

  const cancelled = await api(
    `/api/trip-requests/${requestId}/accept`,
    tokens.recipient,
    "PATCH"
  );

  trips[0].status = "scheduled";
  trips[1].departureAt = new Date(Date.now() - 60 * 1000);

  const expired = await api(
    `/api/trip-requests/${requestId}/accept`,
    tokens.recipient,
    "PATCH"
  );

  assert.equal(cancelled.status, 409);
  assert.equal(expired.status, 409);
  assert.equal(requests[0].status, "pending");
});
