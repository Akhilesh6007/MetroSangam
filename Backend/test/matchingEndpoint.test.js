import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET =
  "registration-test-secret-with-at-least-32-bytes";

const { default: app } = await import("../src/app.js");
const { default: Trip } = await import("../src/models/Trip.js");
const { default: User } = await import("../src/models/User.js");
const { createAccessToken } = await import("../src/utils/accessToken.js");

const ownerId = new mongoose.Types.ObjectId();
const candidateOwnerId = new mongoose.Types.ObjectId();
const ownerTripId = new mongoose.Types.ObjectId();
const candidateTripId = new mongoose.Types.ObjectId();
const ownerToken = createAccessToken(ownerId);
const candidateOwnerToken = createAccessToken(candidateOwnerId);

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
  [
    ownerId.toString(),
    {
      _id: ownerId,
      name: "Trip Owner",
      verificationStatus: "unverified",
      email: "owner-private@example.com",
      passwordHash: "owner-private-hash",
    },
  ],
  [
    candidateOwnerId.toString(),
    {
      _id: candidateOwnerId,
      name: "Compatible Rider",
      verificationStatus: "verified",
      email: "candidate-private@example.com",
      passwordHash: "candidate-private-hash",
    },
  ],
]);

const originalFind = Trip.find;
const originalFindOne = Trip.findOne;
const originalFindById = User.findById;

let trips;
let server;
let baseUrl;

function matchesOwnerLookup(trip, filter) {
  return (
    trip._id.toString() === filter._id.toString() &&
    trip.createdBy.toString() === filter.createdBy?.toString() &&
    trip.status === filter.status &&
    trip.departureAt > filter.departureAt.$gt
  );
}

function matchesCandidateLookup(trip, filter) {
  return (
    trip._id.toString() !== filter._id.$ne.toString() &&
    trip.createdBy.toString() !== filter.createdBy.$ne.toString() &&
    trip.status === filter.status &&
    trip.departureAt >= filter.departureAt.$gte &&
    trip.departureAt <= filter.departureAt.$lte &&
    trip.routeStations.some((station) =>
      filter.routeStations.$in.includes(station)
    )
  );
}

before(() => {
  User.findById = (id) => ({
    select: async () => users.get(id.toString()) || null,
  });

  Trip.findOne = (filter) => ({
    lean: async () =>
      trips.find((trip) => matchesOwnerLookup(trip, filter)) || null,
  });

  Trip.find = (filter) => {
    let results = trips.filter((trip) =>
      matchesCandidateLookup(trip, filter)
    );

    return {
      sort() {
        results.sort(
          (a, b) => a.departureAt - b.departureAt ||
            a._id.toString().localeCompare(b._id.toString())
        );
        return this;
      },
      limit(limit) {
        results = results.slice(0, limit);
        return this;
      },
      populate() {
        return this;
      },
      async lean() {
        return results.map((trip) => ({
          ...trip,
          createdBy: users.get(trip.createdBy.toString()),
        }));
      },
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
      _id: ownerTripId,
      createdBy: ownerId,
      sourceStation: "Hauz Khas",
      destinationStation: "Rajiv Chowk",
      routeStations: route,
      metroLines: ["Yellow Line"],
      departureAt: departure,
      status: "scheduled",
    },
    {
      _id: candidateTripId,
      createdBy: candidateOwnerId,
      sourceStation: "Green Park",
      destinationStation: "Patel Chowk",
      routeStations: route.slice(1, 9),
      metroLines: ["Yellow Line"],
      departureAt: new Date(departure.getTime() + 10 * 60 * 1000),
      status: "scheduled",
    },
  ];
});

after(async () => {
  Trip.find = originalFind;
  Trip.findOne = originalFindOne;
  User.findById = originalFindById;

  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function getMatches(tripId, token = ownerToken) {
  const headers = token
    ? { Authorization: `Bearer ${token}` }
    : {};
  const response = await fetch(
    `${baseUrl}/api/trips/${tripId}/matches`,
    { headers }
  );

  return {
    status: response.status,
    body: await response.json(),
  };
}

test("finds a trip owned by the authenticated user", async () => {
  const result = await getMatches(ownerTripId);

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
});

test("returns matching results for a valid future scheduled trip", async () => {
  const result = await getMatches(ownerTripId);

  assert.equal(result.status, 200);
  assert.equal(result.body.count, 1);
});

test("returns HTTP 404 for a nonexistent trip", async () => {
  const result = await getMatches(new mongoose.Types.ObjectId());

  assert.equal(result.status, 404);
});

test("does not expose another user's trip", async () => {
  const result = await getMatches(ownerTripId, candidateOwnerToken);

  assert.equal(result.status, 404);
});

test("excludes a cancelled owner trip", async () => {
  trips[0].status = "cancelled";

  const result = await getMatches(ownerTripId);

  assert.equal(result.status, 404);
});

test("excludes a past owner trip", async () => {
  trips[0].departureAt = new Date(Date.now() - 60 * 1000);

  const result = await getMatches(ownerTripId);

  assert.equal(result.status, 404);
});

test("requires a JWT", async () => {
  const result = await getMatches(ownerTripId, null);

  assert.equal(result.status, 401);
});

test("includes a valid compatible rider trip", async () => {
  const result = await getMatches(ownerTripId);

  assert.equal(result.status, 200);
  assert.equal(result.body.matches[0].tripId, candidateTripId.toString());
  assert.equal(result.body.matches[0].sharedStationCount, 8);
  assert.equal(result.body.matches[0].departureDifferenceMinutes, 10);
  assert.equal(result.body.matches[0].matchScore, 81);
});

test("excludes the current user's own candidate trips", async () => {
  trips[1].createdBy = ownerId;

  const result = await getMatches(ownerTripId);

  assert.equal(result.status, 200);
  assert.equal(result.body.count, 0);
});

test("does not expose candidate email or password hash", async () => {
  const result = await getMatches(ownerTripId);
  const serialized = JSON.stringify(result.body);

  assert.equal(result.status, 200);
  assert.equal(serialized.includes("candidate-private@example.com"), false);
  assert.equal(serialized.includes("candidate-private-hash"), false);
  assert.equal("email" in result.body.matches[0].rider, false);
  assert.equal("passwordHash" in result.body.matches[0].rider, false);
});
