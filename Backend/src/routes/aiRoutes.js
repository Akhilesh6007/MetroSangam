import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { isAuthenticated } from "../middleware/isAuthenticated.js";
import { chat, createConversation, deleteConversation, getConversation, getStatus, listConversations } from "../ai/aiController.js";

const router = Router();
const limiter = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false });
router.get("/status", getStatus);
router.use(isAuthenticated);
router.post("/chat", limiter, chat);
router.post("/conversations", createConversation);
router.get("/conversations", listConversations);
router.get("/conversations/:id", getConversation);
router.delete("/conversations/:id", deleteConversation);
export default router;
