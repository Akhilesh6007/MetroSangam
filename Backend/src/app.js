
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import tripRoutes from "./routes/tripRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import metroRoutes from "./routes/metroRoutes.js";
import tripRequestRoutes from "./routes/tripRequestRoutes.js";


import chatRoutes from "./routes/chatRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";


const app = express();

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
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    project: "MetroSangam",
    message: "Backend API is running successfully",
  });
});

// 5. Register API routes
app.use("/api/metro", metroRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/trip-requests", tripRequestRoutes);

app.use("/api/chats", chatRoutes);
app.use("/api/ai", aiRoutes);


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
