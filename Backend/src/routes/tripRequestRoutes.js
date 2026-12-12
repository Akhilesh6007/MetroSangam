
import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { isAuthenticated } from "../middleware/isAuthenticated.js";

import {
  acceptTripRequest,
  declineTripRequest,
  getIncomingTripRequests,
  getSentTripRequests,
  sendTripRequest,
  withdrawTripRequest,
} from "../controllers/tripRequestController.js";

const router = Router();

// Authentication must execute first
router.use(isAuthenticated);

const requestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

router.post(
  "/",
  requestLimiter,
  sendTripRequest
);

router.get("/incoming", getIncomingTripRequests);

router.get("/sent", getSentTripRequests);

router.patch("/:id/accept", acceptTripRequest);

router.patch("/:id/decline", declineTripRequest);

router.patch("/:id/withdraw", withdrawTripRequest);

export default router;
