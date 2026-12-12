
import { Router } from "express";

import { isAuthenticated } from "../middleware/isAuthenticated.js";

import {
  createTrip,
  getMyTrips,
  cancelTrip,
  deleteTrip,
} from "../controllers/tripController.js";


import { rateLimit } from "express-rate-limit";

import {
  getMyTripMatches,
} from "../controllers/matchingController.js";


const router = Router();


const matchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

// Every trip endpoint requires JWT authentication
router.use(isAuthenticated);

router.get(
  "/:tripId/matches",
  matchLimiter,
  getMyTripMatches
);

router.post("/", createTrip);

router.get("/", getMyTrips);

router.patch("/:tripId/cancel", cancelTrip);

router.delete("/:tripId", deleteTrip);

export default router;
