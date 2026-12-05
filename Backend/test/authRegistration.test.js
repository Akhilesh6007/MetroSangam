import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET =
  "registration-test-secret-with-at-least-32-bytes";

const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/models/User.js");

const originalCreate = User.create;
const users = new Map();
let server;
let baseUrl;
let lastCreatedUser;

before(() => {
  User.create = async (userData) => {
    if (users.has(userData.email)) {
      const duplicateError = new Error("Duplicate email");
      duplicateError.code = 11000;
      throw duplicateError;
    }

    lastCreatedUser = { ...userData };
    users.set(userData.email, lastCreatedUser);

    return {
      _id: new mongoose.Types.ObjectId(),
      ...userData,
      homeStation: "",
      usualTravelTime: null,
      verificationStatus: "unverified",
    };
  };

  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

beforeEach(() => {
  users.clear();
  lastCreatedUser = undefined;
});

after(async () => {
  User.create = originalCreate;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function register(payload) {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

function validPayload(email) {
  return {
    name: "Metro Test Rider",
    email,
    password: "ExamplePass123!",
  };
}

test("valid registration payload succeeds with HTTP 201", async () => {
  const result = await register(validPayload("valid@example.com"));

  assert.equal(result.status, 201);
  assert.equal(result.body.success, true);
  assert.equal(result.body.user.email, "valid@example.com");
});

test("invalid email is rejected with HTTP 400", async () => {
  const result = await register(validPayload("not-an-email"));

  assert.equal(result.status, 400);
  assert.equal(result.body.success, false);
  assert.equal(lastCreatedUser, undefined);
});

test("missing password is rejected with HTTP 400", async () => {
  const payload = validPayload("missing-password@example.com");
  delete payload.password;

  const result = await register(payload);

  assert.equal(result.status, 400);
  assert.equal(result.body.success, false);
  assert.equal(lastCreatedUser, undefined);
});

test("registration hashes the password", async () => {
  const payload = validPayload("hashed@example.com");
  const result = await register(payload);

  assert.equal(result.status, 201);
  assert.notEqual(lastCreatedUser.passwordHash, payload.password);
  assert.equal(
    await bcrypt.compare(payload.password, lastCreatedUser.passwordHash),
    true
  );
});

test("registration response does not expose the password hash", async () => {
  const result = await register(validPayload("private@example.com"));

  assert.equal(result.status, 201);
  assert.equal("passwordHash" in result.body.user, false);
  assert.equal(JSON.stringify(result.body).includes(lastCreatedUser.passwordHash), false);
});

test("duplicate email is rejected with HTTP 409", async () => {
  const payload = validPayload("duplicate@example.com");

  assert.equal((await register(payload)).status, 201);
  const duplicate = await register(payload);

  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.success, false);
});
