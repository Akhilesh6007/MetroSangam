
import Trip from "../models/Trip.js";
import TripRequest from "../models/TripRequest.js";

import {
  evaluateTripMatch,
} from "../services/matchingService.js";

const validId = (id) =>
  typeof id === "string" &&
  /^[a-f0-9]{24}$/i.test(id);

const REQUEST_FIELDS =
  "trip requesterTrip requester recipient status createdAt updatedAt";
const TRIP_FIELDS =
  "sourceStation destinationStation departureAt metroLines status";

function getPagination(query) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 10000 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    return null;
  }

  return { page, limit };
}

function paginationResponse(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

function invalidRequestId(res) {
  return res.status(400).json({
    success: false,
    message: "Invalid trip request ID",
  });
}

function requestNotFound(res) {
  return res.status(404).json({
    success: false,
    message: "Trip request not found",
  });
}

function requestAlreadyProcessed(res) {
  return res.status(409).json({
    success: false,
    message: "Trip request is no longer pending",
  });
}

// POST /api/trip-requests
export async function sendTripRequest(req, res, next) {
  try {
    const { tripId, requesterTripId } = req.body || {};

    if (!validId(tripId) || !validId(requesterTripId)) {
      return res.status(400).json({
        success: false,
        message: "Valid trip IDs are required",
      });
    }

    const now = new Date();

    // The trip the rider wants to join
    const targetTrip = await Trip.findOne({
      _id: tripId,
      status: "scheduled",
      departureAt: { $gt: now },
    }).lean();

    if (!targetTrip) {
      return res.status(404).json({
        success: false,
        message: "Target trip is unavailable",
      });
    }

    // Prevent users requesting their own trips
    if (
      String(targetTrip.createdBy) ===
      String(req.userId)
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot join your own trip",
      });
    }

    // Requester must own the supporting trip
    const requesterTrip = await Trip.findOne({
      _id: requesterTripId,
      createdBy: req.userId,
      status: "scheduled",
      departureAt: { $gt: now },
    }).lean();

    if (!requesterTrip) {
      return res.status(404).json({
        success: false,
        message: "Your upcoming trip was not found",
      });
    }

    // Validate compatibility on the server
    const match = evaluateTripMatch(
      requesterTrip,
      targetTrip
    );

    if (!match) {
      return res.status(422).json({
        success: false,
        message:
          "These journeys do not meet the matching requirements",
      });
    }

    // Never accept requester/recipient IDs from the client
    const request = await TripRequest.create({
      trip: targetTrip._id,
      requesterTrip: requesterTrip._id,
      requester: req.userId,
      recipient: targetTrip.createdBy,
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Join request sent successfully",
      request,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "You have already requested to join this trip",
      });
    }

    next(error);
  }
}

// GET /api/trip-requests/incoming
export async function getIncomingTripRequests(req, res, next) {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const { page, limit } = pagination;
    const filter = { recipient: req.userId };

    const requestsQuery = TripRequest.find(filter)
      .select(REQUEST_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(
        "requester",
        "name verificationStatus"
      )
      .populate("requesterTrip", TRIP_FIELDS)
      .populate("trip", TRIP_FIELDS)
      .lean();

    const [requests, total] = await Promise.all([
      requestsQuery,
      TripRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      requests,
      pagination: paginationResponse(page, limit, total),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/trip-requests/sent
export async function getSentTripRequests(req, res, next) {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const { page, limit } = pagination;
    const filter = { requester: req.userId };

    const requestsQuery = TripRequest.find(filter)
      .select(REQUEST_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(
        "recipient",
        "name verificationStatus"
      )
      .populate("trip", TRIP_FIELDS)
      .populate("requesterTrip", TRIP_FIELDS)
      .lean();

    const [requests, total] = await Promise.all([
      requestsQuery,
      TripRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      requests,
      pagination: paginationResponse(page, limit, total),
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/trip-requests/:id/accept
export async function acceptTripRequest(req, res, next) {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return invalidRequestId(res);
    }

    const request = await TripRequest.findOne({
      _id: id,
      recipient: req.userId,
    }).lean();

    if (!request) {
      return requestNotFound(res);
    }

    if (request.status !== "pending") {
      return requestAlreadyProcessed(res);
    }

    if (String(request.requester) === String(req.userId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot accept your own request",
      });
    }

    const now = new Date();
    const [targetTrip, requesterTrip] = await Promise.all([
      Trip.findOne({
        _id: request.trip,
        createdBy: req.userId,
        status: "scheduled",
        departureAt: { $gt: now },
      }).lean(),
      Trip.findOne({
        _id: request.requesterTrip,
        createdBy: request.requester,
        status: "scheduled",
        departureAt: { $gt: now },
      }).lean(),
    ]);

    if (!targetTrip || !requesterTrip) {
      return res.status(409).json({
        success: false,
        message: "One or both trips are no longer available",
      });
    }

    if (!evaluateTripMatch(requesterTrip, targetTrip)) {
      return res.status(422).json({
        success: false,
        message:
          "These journeys no longer meet the matching requirements",
      });
    }

    const updatedRequest = await TripRequest.findOneAndUpdate(
      {
        _id: id,
        recipient: req.userId,
        status: "pending",
      },
      { $set: { status: "accepted" } },
      { new: true, runValidators: true }
    ).select(REQUEST_FIELDS);

    if (!updatedRequest) {
      return requestAlreadyProcessed(res);
    }

    return res.status(200).json({
      success: true,
      message: "Trip request accepted",
      request: updatedRequest,
    });
  } catch (error) {
    next(error);
  }
}

async function transitionPendingRequest({
  id,
  userId,
  ownerField,
  status,
}) {
  const request = await TripRequest.findOneAndUpdate(
    {
      _id: id,
      [ownerField]: userId,
      status: "pending",
    },
    { $set: { status } },
    { new: true, runValidators: true }
  ).select(REQUEST_FIELDS);

  if (request) {
    return { request };
  }

  const ownedRequestExists = await TripRequest.exists({
    _id: id,
    [ownerField]: userId,
  });

  return ownedRequestExists
    ? { alreadyProcessed: true }
    : { notFound: true };
}

// PATCH /api/trip-requests/:id/decline
export async function declineTripRequest(req, res, next) {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return invalidRequestId(res);
    }

    const result = await transitionPendingRequest({
      id,
      userId: req.userId,
      ownerField: "recipient",
      status: "declined",
    });

    if (result.notFound) {
      return requestNotFound(res);
    }

    if (result.alreadyProcessed) {
      return requestAlreadyProcessed(res);
    }

    return res.status(200).json({
      success: true,
      message: "Trip request declined",
      request: result.request,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/trip-requests/:id/withdraw
export async function withdrawTripRequest(req, res, next) {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return invalidRequestId(res);
    }

    const result = await transitionPendingRequest({
      id,
      userId: req.userId,
      ownerField: "requester",
      status: "withdrawn",
    });

    if (result.notFound) {
      return requestNotFound(res);
    }

    if (result.alreadyProcessed) {
      return requestAlreadyProcessed(res);
    }

    return res.status(200).json({
      success: true,
      message: "Trip request withdrawn",
      request: result.request,
    });
  } catch (error) {
    next(error);
  }
}
