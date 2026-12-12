
import test from "node:test";
import assert from "node:assert/strict";

import {
  getSharedSegment,
  evaluateTripMatch,
} from "../src/services/matchingService.js";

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

const myTrip = {
  _id: "111111111111111111111111",
  createdBy: "user-a",
  status: "scheduled",
  sourceStation: "Hauz Khas",
  destinationStation: "Rajiv Chowk",
  departureAt: "2030-01-01T10:00:00Z",
  routeStations: route,
  metroLines: ["Yellow Line"],
};

const candidate = {
  _id: "222222222222222222222222",
  createdBy: {
    _id: "user-b",
    name: "Test Rider",
    verificationStatus: "unverified",
    email: "private@example.com",
  },
  status: "scheduled",
  sourceStation: "Green Park",
  destinationStation: "Patel Chowk",
  departureAt: "2030-01-01T10:10:00Z",
  routeStations: route.slice(1, 9),
  metroLines: ["Yellow Line"],
};

test("Finds consecutive shared stations", () => {
  const result = getSharedSegment(
    myTrip.routeStations,
    candidate.routeStations
  );

  assert.equal(result.count, 8);
});

test("Returns a valid commuter match", () => {
  const match = evaluateTripMatch(
    myTrip,
    candidate
  );

  assert.ok(match);
  assert.equal(match.sharedStationCount, 8);
  assert.equal(match.departureDifferenceMinutes, 10);
  assert.equal(match.matchScore, 81);
});

test("Rejects reverse-direction trips", () => {
  const reversed = {
    ...candidate,
    routeStations: [...route].reverse(),
  };

  assert.equal(
    evaluateTripMatch(myTrip, reversed),
    null
  );
});

test("Rejects nonconsecutive overlap", () => {
  const other = {
    ...candidate,
    routeStations: [
      "Hauz Khas",
      "Unrelated Station",
      "AIIMS",
      "Another Station",
      "Jor Bagh",
    ],
  };

  assert.equal(
    evaluateTripMatch(myTrip, other),
    null
  );
});

test("Rejects trips more than 60 minutes apart", () => {
  const other = {
    ...candidate,
    departureAt: "2030-01-01T11:01:00Z",
  };

  assert.equal(
    evaluateTripMatch(myTrip, other),
    null
  );
});

test("Accepts the exact 60-minute boundary", () => {
  const other = {
    ...candidate,
    departureAt: "2030-01-01T11:00:00Z",
  };

  assert.ok(evaluateTripMatch(myTrip, other));
});

test("Excludes the user's own trips", () => {
  const other = {
    ...candidate,
    createdBy: "user-a",
  };

  assert.equal(
    evaluateTripMatch(myTrip, other),
    null
  );
});

test("Excludes cancelled trips", () => {
  const other = {
    ...candidate,
    status: "cancelled",
  };

  assert.equal(
    evaluateTripMatch(myTrip, other),
    null
  );
});

test("Does not expose rider email", () => {
  const result = evaluateTripMatch(
    myTrip,
    candidate
  );

  assert.equal(result.rider.name, "Test Rider");
  assert.equal(
    result.rider.verificationStatus,
    "unverified"
  );
  assert.equal(
    JSON.stringify(result).includes("private@example.com"),
    false
  );
});
