
import "dotenv/config";

import { createServer } from "node:http";
import { Server } from "socket.io";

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
    // Step 1: Connect MongoDB first.
    await connectDB();

    // Step 2: Start the shared HTTP server.
    httpServer.listen(PORT, () => {
      console.log(
        "================================"
      );

      console.log(
        "🚀 MetroSangam Backend Started"
      );

      console.log(
        `Server: http://localhost:${PORT}`
      );

      console.log(
        `Health: http://localhost:${PORT}/api/health`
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
      error.message
    );

    process.exitCode = 1;
  }
};

startServer();
