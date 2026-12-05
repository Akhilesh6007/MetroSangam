
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";

import tripRoutes from "./routes/tripRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import metroRoutes from "./routes/metroRoutes.js";
import tripRequestRoutes from "./routes/tripRequestRoutes.js";


import chatRoutes from "./routes/chatRoutes.js";


const app = express();

// Render terminates TLS at its reverse proxy.
if (process.env.RENDER === "true") {
  app.set("trust proxy", 1);
}

// 1. Security middleware
app.use(helmet());

// 2. CORS before all API routes

 // 2. CORS before all API routes
const allowedOrigins =
  process.env.NODE_ENV === "production"
    ? [process.env.FRONTEND_URL].filter(Boolean)
    : [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        process.env.FRONTEND_URL,
      ].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);


// 3. JSON body parser
app.use(express.json({ limit: "20kb" }));

// 4. Health check
app.get("/api/live", (req, res) => {
  res.json({ success: true, project: "MetroSangam" });
});

app.get("/api/health", (req, res) => {
  const ready = mongoose.connection.readyState === 1 && !app.get("shuttingDown");
  res.status(ready ? 200 : 503).json({
    success: ready,
    project: "MetroSangam",
    database: ready ? "connected" : "unavailable",
    message: ready ? "Backend API is ready" : "Backend API is unavailable",
  });
});

// 5. Register API routes
app.use("/api/metro", metroRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/trip-requests", tripRequestRoutes);

app.use("/api/chats", chatRoutes);


// 6. Handle unknown API endpoints
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// 7. Centralized error handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  console.error(err);

  const status =
    Number.isInteger(err.status) &&
    err.status >= 400 &&
    err.status <= 599
      ? err.status
      : 500;

  res.status(status).json({
    success: false,
    message:
      process.env.NODE_ENV === "production" &&
      status >= 500
        ? "Internal server error"
        : err.message || "Something went wrong",
  });
});

export default app;
