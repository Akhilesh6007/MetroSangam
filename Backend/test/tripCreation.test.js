import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET =
  "registration-test-secret-with-at-least-32-bytes";

const { default: app } = await import("../src/app.js");
const { default: Trip } = await import("../src/models/Trip.js");
const { default: User } = await import("../src/models/User.js");
const { createAccessToken } = await import("../src/utils/accessToken.js");

const authenticatedUserId = new mongoose.Types.ObjectId();
const originalCreate = Trip.create;
const originalFindById = User.findById;
const accessToken = createAccessToken(authenticatedUserId);

let server;
let baseUrl;
let savedTrip;

before(() => {
  User.findById = (id) => ({
    select: async () =>
      id.toString() === authenticatedUserId.toString()
        ? {
            _id: authenticatedUserId,
            name: "Authenticated Rider",
            email: "authenticated@example.com",
          }
        : null,
  });

  Trip.create = async (tripData) => {
    savedTrip = { ...tripData };

    return {
      _id: new mongoose.Types.ObjectId(),
      ...tripData,
    };
  };

  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

beforeEach(() => {
  savedTrip = undefined;
});

after(async () => {
  Trip.create = originalCreate;
  User.findById = originalFindById;

  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

function futureDeparture() {
  return new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
}

function sevenDigitFutureDeparture() {
  return futureDeparture().replace("Z", "0000Z");
}

function validPayload() {
  return {
    sourceStation: "Hauz Khas",
    destinationStation: "Rajiv Chowk",
    departureAt: futureDeparture(),
    description: "MetroSangam test commute",
  };
}

async function createTrip(payload, token = accessToken) {
  const headers = { "Content-Type": "application/json" };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}/api/trips`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

test("valid authenticated trip creation returns HTTP 201", async () => {
  const result = await createTrip(validPayload());

  assert.equal(result.status, 201);
  assert.equal(result.body.success, true);
  assert.equal(result.body.trip.status, "scheduled");
});

test("accepts a valid seven-digit fractional-second UTC timestamp", async () => {
  const payload = validPayload();
  payload.departureAt = sevenDigitFutureDeparture();

  const result = await createTrip(payload);

  assert.equal(result.status, 201);
  assert.equal(savedTrip.departureAt instanceof Date, true);
  assert.equal(Number.isNaN(savedTrip.departureAt.getTime()), false);
});

test("rejects a past departure date with HTTP 400", async () => {
  const payload = validPayload();
  payload.departureAt = new Date(Date.now() - 60 * 1000).toISOString();

  const result = await createTrip(payload);

  assert.equal(result.status, 400);
  assert.equal(savedTrip, undefined);
});

test("rejects an invalid station with HTTP 400", async () => {
  const payload = validPayload();
  payload.sourceStation = "Not A Metro Station";

  const result = await createTrip(payload);

  assert.equal(result.status, 400);
  assert.equal(savedTrip, undefined);
});

test("rejects missing required fields with HTTP 400", async () => {
  const payload = validPayload();
  delete payload.destinationStation;

  const result = await createTrip(payload);

  assert.equal(result.status, 400);
  assert.equal(savedTrip, undefined);
});

test("rejects a missing JWT with HTTP 401", async () => {
  const result = await createTrip(validPayload(), null);

  assert.equal(result.status, 401);
  assert.equal(savedTrip, undefined);
});

test("client-supplied createdBy cannot override the authenticated user", async () => {
  const clientSuppliedId = new mongoose.Types.ObjectId();
  const payload = {
    ...validPayload(),
    createdBy: clientSuppliedId.toString(),
  };

  const result = await createTrip(payload);

  assert.equal(result.status, 201);
  assert.equal(savedTrip.createdBy.toString(), authenticatedUserId.toString());
  assert.notEqual(savedTrip.createdBy.toString(), clientSuppliedId.toString());
});

test("successful creation calculates route stations and metro lines", async () => {
  const result = await createTrip(validPayload());

  assert.equal(result.status, 201);
  assert.equal(savedTrip.routeStations[0], "Hauz Khas");
  assert.equal(savedTrip.routeStations.at(-1), "Rajiv Chowk");
  assert.equal(savedTrip.routeStations.length, 10);
  assert.deepEqual(savedTrip.metroLines, ["Yellow Line"]);
});

test("saved trip ownership matches the authenticated user", async () => {
  const result = await createTrip(validPayload());

  assert.equal(result.status, 201);
  assert.equal(savedTrip.createdBy.toString(), authenticatedUserId.toString());
});
