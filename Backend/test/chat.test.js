
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import mongoose from "mongoose";

import Message from "../src/models/Message.js";
import app from "../src/app.js";

const makeMessage = (content) =>
  new Message({
    tripRequest:
      new mongoose.Types.ObjectId(),
    sender:
      new mongoose.Types.ObjectId(),
    content,
  });

test("Accepts a valid message", async () => {
  const message = makeMessage(
    "Hi! Are we meeting near Gate 2?"
  );

  await message.validate();

  assert.equal(
    message.content,
    "Hi! Are we meeting near Gate 2?"
  );
});

test("Rejects an empty message", async () => {
  const message = makeMessage("   ");

  await assert.rejects(
    message.validate(),
    (error) => error.name === "ValidationError"
  );
});

test("Rejects messages over 2000 characters", async () => {
  const message = makeMessage("a".repeat(2001));

  await assert.rejects(
    message.validate(),
    (error) => error.name === "ValidationError"
  );
});

test("Requires both participant references", async () => {
  const message = new Message({
    content: "Hello",
  });

  await assert.rejects(
    message.validate(),
    (error) => error.name === "ValidationError"
  );
});

test("All Chat API routes require JWT", async () => {
  const server = app.listen(0, "127.0.0.1");

  try {
    await once(server, "listening");

    const address = server.address();

    const baseUrl =
      `http://127.0.0.1:${address.port}`;

    const requestId =
      "111111111111111111111111";

    const requests = [
      {
        path: "/api/chats",
        options: { method: "GET" },
      },
      {
        path:
          `/api/chats/${requestId}/messages`,
        options: { method: "GET" },
      },
      {
        path:
          `/api/chats/${requestId}/messages`,
        options: {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: "Hello",
          }),
        },
      },
    ];

    for (const request of requests) {
      const response = await fetch(
        baseUrl + request.path,
        request.options
      );

      assert.equal(
        response.status,
        401,
        `${request.options.method} ${request.path}`
      );
    }
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) =>
        error ? reject(error) : resolve()
      );
    });
  }
});
