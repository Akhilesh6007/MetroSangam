
import "dotenv/config";
import mongoose from "mongoose";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

import connectDB from "../config/database/db.js";
import User from "../models/User.js";

let testUserId = null;

try {
  await connectDB();
  await User.init();

  const email =
    `smoke-${crypto.randomUUID()}@example.com`;

  const password = crypto.randomBytes(24).toString("hex");
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: "MetroSangam Test",
    email,
    passwordHash,
    homeStation: "Hauz Khas",
    usualTravelTime: "09:15",
  });

  testUserId = user._id;

  console.log("User document created");

  const savedUser = await User.findById(
    testUserId
  ).lean();

  if (
    !savedUser ||
    savedUser.name !== "MetroSangam Test" ||
    savedUser.passwordHash !== undefined ||
    savedUser.verificationStatus !== "unverified"
  ) {
    throw new Error("User model verification failed");
  }

  console.log("User document retrieved");
  console.log("Password hash excluded from query");
  console.log("User model test PASSED");
} catch (error) {
  console.error("Test failed:", error.message);
  process.exitCode = 1;
} finally {
  try {
    if (testUserId) {
      await User.deleteOne({ _id: testUserId });
      console.log("Test document cleaned up");
    }
  } catch (error) {
    console.error("Cleanup failed:", error.message);
    process.exitCode = 1;
  }

  await mongoose.disconnect();
}
