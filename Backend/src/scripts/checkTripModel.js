
import "dotenv/config";
import mongoose from "mongoose";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

import connectDB from "../config/database/db.js";
import User from "../models/User.js";
import Trip from "../models/Trip.js";

let testUser = null;
let testTrip = null;

try {
  await connectDB();

  await User.init();
  await Trip.init();

  // Create temporary test account
  const email =
    `trip-test-${crypto.randomUUID()}@example.com`;

  const passwordHash = await bcrypt.hash(
    crypto.randomBytes(24).toString("hex"),
    12
  );

  testUser = await User.create({
    name: "Trip Test User",
    email,
    passwordHash,
  });

  console.log("Test user created");

  // Departure one day in the future
  const departureAt = new Date(
    Date.now() + 24 * 60 * 60 * 1000
  );

  // Create test trip
  testTrip = await Trip.create({
    createdBy: testUser._id,
    sourceStation: "Hauz Khas",
    destinationStation: "AIIMS",
    routeStations: [
      "Hauz Khas",
      "Green Park",
      "AIIMS",
    ],
    metroLines: ["Yellow"],
    departureAt,
    description: "MetroSangam test journey",
  });

  console.log("Trip created successfully");

  // Retrieve trip and user
  const savedTrip = await Trip.findById(
    testTrip._id
  ).populate("createdBy", "name email");

  if (
    !savedTrip ||
    savedTrip.sourceStation !== "Hauz Khas" ||
    savedTrip.destinationStation !== "AIIMS" ||
    savedTrip.status !== "scheduled" ||
    savedTrip.routeStations.length !== 3 ||
    !savedTrip.createdBy
  ) {
    throw new Error("Trip validation failed");
  }

  console.log("Trip retrieved successfully");
  console.log(
    "Trip owner:",
    savedTrip.createdBy.name
  );
  console.log("TRIP MODEL TEST PASSED");

} catch (error) {
  console.error("Test failed:", error.message);
  process.exitCode = 1;

} finally {
  try {
    if (testTrip) {
      await Trip.deleteOne({ _id: testTrip._id });
    }

    if (testUser) {
      await User.deleteOne({ _id: testUser._id });
    }

    console.log("Test data cleaned up");
  } catch (error) {
    console.error("Cleanup failed:", error.message);
    process.exitCode = 1;
  }

  await mongoose.disconnect();
}
