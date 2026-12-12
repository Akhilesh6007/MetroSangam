
import { Router } from "express";

import {
  getMetroStations,
  findMetroRoute,
} from "../services/metroRouteService.js";


import {
  METRO_LINES,
  NETWORK_IS_PARTIAL,
} from "../data/delhiMetroRoutes.js";


import { METRO_FARE_DATA } from "../data/metroFareData.js";

import { VERIFIED_DMRC_FARES } from "../data/verifiedDmrcFares.js";

import {
  getStationFacilities,
} from "../data/metroStationFacilities.js";





const router = Router();

// ========================================
// GET /api/metro/station-facilities
// Example:
// ?station=Rajiv%20Chowk
// ========================================

router.get("/station-facilities", (req, res) => {
  const { station } = req.query;

  if (
    typeof station !== "string" ||
    !station.trim() ||
    station.length > 100
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid station name is required.",
    });
  }

  const canonicalStation = getMetroStations().find(
    (name) =>
      name.toLowerCase() ===
      station.trim().toLowerCase()
  );

  if (!canonicalStation) {
    return res.status(404).json({
      success: false,
      message: "Station not found in MetroSangam.",
    });
  }

  const data = getStationFacilities(
    canonicalStation
  );

  res.set("Cache-Control", "public, max-age=300");

  return res.status(200).json({
    success: true,
    data,
  });
});



// GET /api/metro/journey-fare
// Only returns fares validated against official data.

router.get("/journey-fare", (req, res) => {
  const { sourceStation, destinationStation } = req.query;

  if (
    typeof sourceStation !== "string" ||
    typeof destinationStation !== "string" ||
    !sourceStation.trim() ||
    !destinationStation.trim() ||
    sourceStation.length > 100 ||
    destinationStation.length > 100
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid source and destination stations are required.",
    });
  }

  res.set("Cache-Control", "no-store");

  try {
    // Reuse the existing routing service
    // for canonical names and network validation.
    const route = findMetroRoute(
      sourceStation,
      destinationStation
    );

    const unsupportedLines = [
      "Airport Express",
      "Aqua Line",
      "Rapid Metro Gurgaon",
    ];

    const includesSpecialOperator =
      route.metroLines.some((line) =>
        unsupportedLines.includes(line)
      );

    if (includesSpecialOperator) {
      return res.json({
        success: true,
        status: "unsupported",
        sourceStation: route.sourceStation,
        destinationStation: route.destinationStation,
        message:
          "This journey requires operator-specific fare information.",
      });
    }

    // Only an explicitly verified, directional pair
    // can produce a fare.
    const record = VERIFIED_DMRC_FARES.find(
      (item) =>
        item.sourceStation === route.sourceStation &&
        item.destinationStation === route.destinationStation
    );

    const validRecord =
      record &&
      Number.isInteger(record.weekdayFare) &&
      record.weekdayFare > 0 &&
      Number.isInteger(record.holidayFare) &&
      record.holidayFare > 0 &&
      typeof record.verifiedOn === "string" &&
      typeof record.sourceUrl === "string" &&
      record.sourceUrl.startsWith("https://");

    if (!validRecord) {
      return res.json({
        success: true,
        status: "unavailable",
        sourceStation: route.sourceStation,
        destinationStation: route.destinationStation,
        message:
          "Verified station-to-station fare is not available yet.",
      });
    }

    return res.json({
      success: true,
      status: "verified",
      sourceStation: route.sourceStation,
      destinationStation: route.destinationStation,
      fare: {
        currency: "INR",
        weekdayFare: record.weekdayFare,
        holidayFare: record.holidayFare,
      },
      verifiedOn: record.verifiedOn,
      sourceUrl: record.sourceUrl,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});



// GET /api/metro/fare-slabs
// Published DMRC fare reference information.

router.get("/fare-slabs", (_req, res) => {
  res.set("Cache-Control", "public, max-age=300");

  return res.status(200).json({
    success: true,
    data: METRO_FARE_DATA,
    isStationSpecificFare: false,
  });
});



// GET /api/metro/network
// Return ordered metro line segments for map rendering.

router.get("/network", (_req, res) => {
  const routes = Object.entries(METRO_LINES).map(
    ([name, stations]) => ({
      name,
      stations,
      stationCount: stations.length,
    })
  );

  const uniqueStations = new Set(
    routes.flatMap((route) => route.stations)
  );

  res.set("Cache-Control", "public, max-age=300");

  return res.status(200).json({
    success: true,
    stationCount: uniqueStations.size,
    routeSegmentCount: routes.length,
    isPartialNetwork: NETWORK_IS_PARTIAL,
    routes,
  });
});


// ============================================
// GET /api/metro/stations
// Return all supported metro stations
// ============================================

router.get("/stations", (req, res) => {
  try {
    const stations = getMetroStations();

    res.set("Cache-Control", "public, max-age=300");

    return res.status(200).json({
      success: true,
      count: stations.length,
      stations,
      isPartialNetwork: true,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve metro stations",
    });
  }
});

// ============================================
// GET /api/metro/route
// Find route between two stations
// ============================================

router.get("/route", (req, res) => {
  const { source, destination } = req.query;

  if (
    typeof source !== "string" ||
    typeof destination !== "string" ||
    source.length > 100 ||
    destination.length > 100
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid source and destination are required",
    });
  }

  try {
    const route = findMetroRoute(
      source,
      destination
    );

    return res.status(200).json({
      success: true,
      route,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;
