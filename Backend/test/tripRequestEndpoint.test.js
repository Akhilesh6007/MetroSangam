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
const requesterTripId = new mongoose.Types.ObjectId();
const targetTripId = new mongoose.Types.ObjectId();
const accessToken = createAccessToken(requesterId);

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

const originalTripFindOne = Trip.findOne;
const originalRequestCreate = TripRequest.create;
const originalUserFindById = User.findById;

let trips;
let savedRequest;
let duplicateRequest;
let server;
let baseUrl;

function matchesTrip(trip, filter) {
  return (
    trip._id.toString() === filter._id.toString() &&
    (!filter.createdBy ||
      trip.createdBy.toString() === filter.createdBy.toString()) &&
    trip.status === filter.status &&
    trip.departureAt > filter.departureAt.$gt
  );
}

before(() => {
  User.findById = (id) => ({
    select: async () =>
      id.toString() === requesterId.toString()
        ? {
            _id: requesterId,
            name: "Requesting Rider",
            email: "requester@example.com",
          }
        : null,
  });

  Trip.findOne = (filter) => ({
    lean: async () =>
      trips.find((trip) => matchesTrip(trip, filter)) || null,
  });

  TripRequest.create = async (requestData) => {
    if (duplicateRequest) {
      const error = new Error("Duplicate request");
      error.code = 11000;
      throw error;
    }

    savedRequest = { ...requestData };

    return {
      _id: new mongoose.Types.ObjectId(),
      ...requestData,
    };
  };

  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

beforeEach(() => {
  const departure = new Date(Date.now() + 2 * 60 * 60 * 1000);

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
  savedRequest = undefined;
  duplicateRequest = false;
});

after(async () => {
  Trip.findOne = originalTripFindOne;
  TripRequest.create = originalRequestCreate;
  User.findById = originalUserFindById;

  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

function validPayload() {
  return {
    tripId: targetTripId.toString(),
    requesterTripId: requesterTripId.toString(),
  };
}

async function postRequest(payload, token = accessToken) {
  const headers = { "Content-Type": "application/json" };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}/api/trip-requests`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

test("POST /api/trip-requests reaches the authenticated router", async () => {
  const result = await postRequest({}, null);

  assert.equal(result.status, 401);
  assert.equal(result.body.message, "Authentication required");
});

test("an authenticated request reaches the controller", async () => {
  const result = await postRequest({});

  assert.equal(result.status, 400);
  assert.equal(result.body.message, "Valid trip IDs are required");
});

test("rejects invalid trip IDs with HTTP 400", async () => {
  const result = await postRequest({
    tripId: "invalid",
    requesterTripId: "also-invalid",
  });

  assert.equal(result.status, 400);
});

test("users cannot request to join their own trips", async () => {
  trips[1].createdBy = requesterId;

  const result = await postRequest(validPayload());

  assert.equal(result.status, 400);
  assert.equal(result.body.message, "You cannot join your own trip");
});

test("requesters must own their supporting trips", async () => {
  trips[0].createdBy = recipientId;

  const result = await postRequest(validPayload());

  assert.equal(result.status, 404);
  assert.equal(result.body.message, "Your upcoming trip was not found");
});

test("incompatible journeys are rejected", async () => {
  trips[1].routeStations = [
    "Dwarka Sector 21",
    "Dwarka Sector 8",
    "Dwarka Sector 9",
  ];

  const result = await postRequest(validPayload());

  assert.equal(result.status, 422);
});

test("duplicate join requests are rejected", async () => {
  duplicateRequest = true;

  const result = await postRequest(validPayload());

  assert.equal(result.status, 409);
});

test("a compatible request returns HTTP 201 with server-assigned identities", async () => {
  const payload = {
    ...validPayload(),
    requester: recipientId.toString(),
    recipient: requesterId.toString(),
    status: "accepted",
  };

  const result = await postRequest(payload);

  assert.equal(result.status, 201);
  assert.equal(result.body.success, true);
  assert.equal(result.body.request.status, "pending");
  assert.equal(savedRequest.status, "pending");
  assert.equal(savedRequest.requester.toString(), requesterId.toString());
  assert.equal(savedRequest.recipient.toString(), recipientId.toString());
  assert.equal(savedRequest.trip.toString(), targetTripId.toString());
  assert.equal(
    savedRequest.requesterTrip.toString(),
    requesterTripId.toString()
  );
});
