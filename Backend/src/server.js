
import "dotenv/config";

import { createServer } from "node:http";
import { Server } from "socket.io";
import mongoose from "mongoose";

import app from "./app.js";
import connectDB from "./config/database/db.js";

import { registerChatSocket } from "./socket/chatSocket.js";
import { authenticateSocketToken } from "./socket/authenticateSocketToken.js";

// ======================================
// SERVER CONFIGURATION
// ======================================

const PORT = Number(process.env.PORT || 8080);

const FRONTEND_URL =
  process.env.FRONTEND_URL ||
  "http://localhost:5173";

// ======================================
// CREATE HTTP SERVER
// ======================================

// Express and Socket.IO share one server.
const httpServer = createServer(app);

// ======================================
// INITIALIZE SOCKET.IO
// ======================================

const io = new Server(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// ======================================
// SOCKET.IO AUTHENTICATION
// ======================================

// Verify the existing JWT and authorize
// private chat-room membership.
//
// registerChatSocket must reject invalid
// tokens and unauthorized conversations.
registerChatSocket(io, {
  authenticateToken: authenticateSocketToken,
});


app.set("io", io);


// ======================================
// HANDLE SERVER ERRORS
// ======================================

httpServer.on("error", (error) => {
  console.error(
    "Server error:",
    error.message
  );

  process.exitCode = 1;
});

// ======================================
// START SERVER
// ======================================

const startServer = async () => {
  try {
    if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
      throw new Error("PORT must be an integer between 1 and 65535");
    }
    if (Buffer.byteLength(process.env.ACCESS_TOKEN_SECRET || "") < 32) {
      throw new Error("ACCESS_TOKEN_SECRET must contain at least 32 bytes");
    }
    if (process.env.NODE_ENV === "production" && !process.env.FRONTEND_URL) {
      throw new Error("FRONTEND_URL is required in production");
    }
    // Step 1: Connect MongoDB first.
    await connectDB();

    // Step 2: Start the shared HTTP server.
    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(
        "================================"
      );

      console.log(
        "🚀 MetroSangam Backend Started"
      );

      console.log(
        `Server listening on 0.0.0.0:${PORT}`
      );

      console.log(
        "Readiness endpoint: /api/health"
      );

      console.log(
        "Socket.IO: Initialized"
      );

      console.log(
        "Socket authentication: Configured"
      );

      console.log(
        "================================"
      );
    });

  } catch (error) {
    console.error(
      "Backend startup failed:",
      "Check database connectivity and required environment variables"
    );

    await mongoose.disconnect();
    io.close();
    process.exitCode = 1;
  }
};

startServer();

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  app.set("shuttingDown", true);
  const timeout = setTimeout(() => process.exit(1), 25000);
  timeout.unref();
  io.close(async () => {
    await mongoose.disconnect();
    clearTimeout(timeout);
    process.exitCode = 0;
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
