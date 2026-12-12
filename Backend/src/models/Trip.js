
import mongoose from "mongoose";

const tripSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    sourceStation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    destinationStation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    routeStations: {
      type: [String],
      required: true,
      validate: {
        validator(stations) {
          return (
            stations.length >= 2 &&
            stations[0] === this.sourceStation &&
            stations[stations.length - 1] ===
              this.destinationStation
          );
        },
        message:
          "Route must start and end at the selected stations",
      },
    },

    metroLines: {
      type: [String],
      default: [],
    },

    departureAt: {
      type: Date,
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    status: {
      type: String,
      enum: ["scheduled", "cancelled", "completed"],
      default: "scheduled",
    },
  },
  {
    timestamps: true,
  }
);

// Search upcoming trips efficiently
tripSchema.index({
  status: 1,
  departureAt: 1,
});

// Search trips belonging to a user
tripSchema.index({
  createdBy: 1,
  departureAt: -1,
});

const Trip = mongoose.model("Trip", tripSchema);

export default Trip;
