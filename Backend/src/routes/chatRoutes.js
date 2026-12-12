
import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  isAuthenticated,
} from "../middleware/isAuthenticated.js";

import {
  getConversations,
  getMessages,
  sendMessage,
  updateMessageReceipts,
} from "../controllers/chatController.js";

const router = Router();

// All chat endpoints require authentication
router.use(isAuthenticated);

// Limit message sending to reduce spam
const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const receiptLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

// List accepted conversations
router.get("/", getConversations);

// Retrieve conversation history
router.get("/:requestId/messages", getMessages);

router.post(
  "/:requestId/receipts",
  receiptLimiter,
  updateMessageReceipts
);

// Send a private message
router.post(
  "/:requestId/messages",
  messageLimiter,
  sendMessage
);

export default router;
