
import mongoose from "mongoose";

const tripRequestSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    requesterTrip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "declined",
        "withdrawn",
      ],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate requests to the same trip
tripRequestSchema.index(
  { trip: 1, requester: 1 },
  { unique: true }
);

// Support incoming/outgoing request queries
tripRequestSchema.index({
  recipient: 1,
  status: 1,
  createdAt: -1,
});

tripRequestSchema.index({
  recipient: 1,
  createdAt: -1,
});

tripRequestSchema.index({
  requester: 1,
  createdAt: -1,
});

const TripRequest = mongoose.model(
  "TripRequest",
  tripRequestSchema
);

export default TripRequest;
