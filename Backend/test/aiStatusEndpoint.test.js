import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

process.env.AI_ENABLED = "false";
const { default: app } = await import("../src/app.js");

test("AI status distinguishes disabled service without authentication", async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/ai/status`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.status.state, "disabled");
    assert.equal(Object.hasOwn(body.status, "geminiApiKey"), false);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("AI chat remains authenticated", async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/ai/chat`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: "hello" }) });
    assert.equal(response.status, 401);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
