import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET =
  "login-test-secret-with-at-least-32-bytes";

const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/models/User.js");
const { verifyAccessToken } = await import(
  "../src/utils/accessToken.js"
);

const originalFindOne = User.findOne;
const userId = new mongoose.Types.ObjectId();
const passwordHash = await bcrypt.hash("ExamplePass123!", 4);
let server;
let baseUrl;

const storedUser = {
  _id: userId,
  name: "Login Test Rider",
  email: "login@example.com",
  passwordHash,
  homeStation: "",
  usualTravelTime: null,
  verificationStatus: "unverified",
};

before(() => {
  User.findOne = ({ email }) => ({
    select: async () =>
      email === storedUser.email ? storedUser : null,
  });

  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  User.findOne = originalFindOne;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function login(payload) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

test("valid login returns a verifiable access token", async () => {
  const result = await login({
    email: "login@example.com",
    password: "ExamplePass123!",
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
  assert.equal(
    verifyAccessToken(result.body.accessToken).sub,
    userId.toString()
  );
});

test("login normalizes email case and whitespace", async () => {
  const result = await login({
    email: "  LOGIN@EXAMPLE.COM  ",
    password: "ExamplePass123!",
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.user.email, storedUser.email);
});

test("wrong password is rejected without identifying the account", async () => {
  const result = await login({
    email: "login@example.com",
    password: "WrongPass123!",
  });

  assert.equal(result.status, 401);
  assert.equal(result.body.message, "Invalid email or password");
});

test("unknown email uses the same rejection response", async () => {
  const result = await login({
    email: "unknown@example.com",
    password: "ExamplePass123!",
  });

  assert.equal(result.status, 401);
  assert.equal(result.body.message, "Invalid email or password");
});

test("missing credentials are rejected with HTTP 400", async () => {
  const result = await login({ email: "login@example.com" });

  assert.equal(result.status, 400);
  assert.equal(result.body.success, false);
});

test("login response never exposes the password hash", async () => {
  const result = await login({
    email: "login@example.com",
    password: "ExamplePass123!",
  });

  assert.equal(result.status, 200);
  assert.equal("passwordHash" in result.body.user, false);
  assert.equal(JSON.stringify(result.body).includes(passwordHash), false);
});
