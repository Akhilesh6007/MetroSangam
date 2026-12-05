import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";

test("health distinguishes a live process from database readiness", async () => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/api/live`)).status, 200);
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 503);
    assert.equal((await response.json()).database, "unavailable");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("production entry point starts against disposable MongoDB", { timeout: 30000 }, async () => {
  const database = await MongoMemoryServer.create();
  const reservation = createServer().listen(0, "127.0.0.1");
  await once(reservation, "listening");
  const port = reservation.address().port;
  await new Promise((resolve) => reservation.close(resolve));
  const child = spawn(process.execPath, ["src/server.js"], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      RENDER: "true",
      PORT: String(port),
      MONGO_URI: database.getUri("metrosangam"),
      ACCESS_TOKEN_SECRET: "disposable-deployment-test-secret-with-32-bytes",
      FRONTEND_URL: "https://metro-sangam.vercel.app",
    },
    stdio: "ignore",
  });
  const exited = once(child, "exit");
  try {
    const base = `http://127.0.0.1:${port}`;
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      assert.equal(child.exitCode, null, "Server exited before readiness");
      try {
        const response = await fetch(`${base}/api/health`, {
          signal: AbortSignal.timeout(1000),
          headers: { Origin: "https://metro-sangam.vercel.app" },
        });
        if (response.status === 200) {
          assert.equal((await response.json()).database, "connected");
          assert.equal(response.headers.get("access-control-allow-origin"), "https://metro-sangam.vercel.app");
          ready = true;
          break;
        }
      } catch {
        // A refused connection is expected while the database connects.
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.equal(ready, true, "Server never became ready");
    assert.equal((await fetch(`${base}/api/auth/me`)).status, 401);
    const preflight = await fetch(`${base}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://metro-sangam.vercel.app",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,authorization",
      },
    });
    assert.equal(preflight.status, 204);
  } finally {
    child.kill("SIGTERM");
    await exited;
    await database.stop();
  }
});
