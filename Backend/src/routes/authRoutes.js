
import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  register,
  login,
  getCurrentUser,
} from "../controllers/authController.js";

import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
});

router.post("/register", authLimiter, register);

router.post("/login", authLimiter, login);

router.get("/me", isAuthenticated, getCurrentUser);

export default router;
