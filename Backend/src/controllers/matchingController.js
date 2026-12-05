
import Trip from "../models/Trip.js";

import {
  evaluateTripMatch,
  MATCH_WINDOW_MS,
} from "../services/matchingService.js";

const CANDIDATE_LIMIT = 200;
const RESULT_LIMIT = 20;

export async function getMyTripMatches(req, res, next) {
  try {
    const { tripId } = req.params;

    if (!/^[a-f\d]{24}$/i.test(tripId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip ID",
      });
    }

    const now = Date.now();

    // Only the owner may search using their trip.
    const myTrip = await Trip.findOne({
      _id: tripId,
      createdBy: req.userId,
      status: "scheduled",
      departureAt: { $gt: new Date(now) },
    }).lean();

    if (!myTrip) {
      return res.status(404).json({
        success: false,
        message: "Upcoming trip not found",
      });
    }

    const departure = new Date(
      myTrip.departureAt
    ).getTime();

    const candidates = await Trip.find({
      _id: { $ne: myTrip._id },
      createdBy: { $ne: req.userId },
      status: "scheduled",
      departureAt: {
        $gte: new Date(
          Math.max(now, departure - MATCH_WINDOW_MS)
        ),
        $lte: new Date(
          departure + MATCH_WINDOW_MS
        ),
      },
      routeStations: {
        $in: myTrip.routeStations,
      },
    })
      .sort({ departureAt: 1, _id: 1 })
      .limit(CANDIDATE_LIMIT)
      .populate(
        "createdBy",
        "name verificationStatus"
      )
      .lean();

    const matches = candidates
      .filter((trip) => trip.createdBy)
      .map((trip) =>
        evaluateTripMatch(myTrip, trip)
      )
      .filter(Boolean)
      .sort(
        (a, b) =>
          b.matchScore - a.matchScore ||
          a.departureDifferenceMinutes -
            b.departureDifferenceMinutes
      )
      .slice(0, RESULT_LIMIT);

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches,
      minimumSharedStations: 3,
      departureWindowMinutes: 60,
      candidateSearchTruncated:
        candidates.length === CANDIDATE_LIMIT,
      resultLimit: RESULT_LIMIT,
    });
  } catch (error) {
    next(error);
  }
}
