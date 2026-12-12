
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    homeStation: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    usualTravelTime: {
      type: String,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: null,
    },

    verificationStatus: {
      type: String,
      enum: ["unverified", "verified"],
      default: "unverified",
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
