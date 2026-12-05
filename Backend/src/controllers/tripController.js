
import Trip from "../models/Trip.js";
import { findMetroRoute } from "../services/metroRouteService.js";

const objectIdPattern = /^[a-f\d]{24}$/i;

// Require a date/time with explicit timezone
const isoDatePattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i;

function validTripId(id) {
  return typeof id === "string" && objectIdPattern.test(id);
}

// POST /api/trips
export async function createTrip(req, res) {
  const {
    sourceStation,
    destinationStation,
    departureAt,
    description = "",
  } = req.body || {};

  if (
    typeof sourceStation !== "string" ||
    typeof destinationStation !== "string" ||
    !sourceStation.trim() ||
    !destinationStation.trim() ||
    sourceStation.length > 100 ||
    destinationStation.length > 100 ||
    typeof description !== "string" ||
    description.length > 500 ||
    typeof departureAt !== "string" ||
    !isoDatePattern.test(departureAt)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid trip details",
    });
  }

  const departureDate = new Date(departureAt);

  if (
    Number.isNaN(departureDate.getTime()) ||
    departureDate.getTime() <= Date.now()
  ) {
    return res.status(400).json({
      success: false,
      message: "Departure must be a valid future date",
    });
  }

  let route;

  try {
    // Never trust client-provided routeStations
    route = findMetroRoute(
      sourceStation,
      destinationStation
    );
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  // Ownership comes from verified JWT middleware
  const trip = await Trip.create({
    createdBy: req.userId,
    sourceStation: route.sourceStation,
    destinationStation: route.destinationStation,
    routeStations: route.routeStations,
    metroLines: route.metroLines,
    departureAt: departureDate,
    description: description.trim(),
    status: "scheduled",
  });

  return res.status(201).json({
    success: true,
    message: "Trip created successfully",
    trip,
  });
}

// GET /api/trips?page=1
export async function getMyTrips(req, res) {
  const page = Number(req.query.page || 1);
  const limit = 10;

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 10000
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid page number",
    });
  }

  const filter = {
    createdBy: req.userId,
  };

  const [trips, total] = await Promise.all([
    Trip.find(filter)
      .sort({ departureAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Trip.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    trips,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

// PATCH /api/trips/:tripId/cancel
export async function cancelTrip(req, res) {
  const { tripId } = req.params;

  if (!validTripId(tripId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid trip ID",
    });
  }

  const trip = await Trip.findOneAndUpdate(
    {
      _id: tripId,
      createdBy: req.userId,
      status: "scheduled",
    },
    {
      $set: {
        status: "cancelled",
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Scheduled trip not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Trip cancelled successfully",
    trip,
  });
}

// DELETE /api/trips/:tripId
export async function deleteTrip(req, res) {
  const { tripId } = req.params;

  if (!validTripId(tripId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid trip ID",
    });
  }

  const trip = await Trip.findOneAndDelete({
    _id: tripId,
    createdBy: req.userId,
  });

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Trip not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Trip deleted successfully",
  });
}
