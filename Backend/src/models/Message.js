import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    tripRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TripRequest",
      required: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

messageSchema.index({
  tripRequest: 1,
  createdAt: -1,
  _id: -1,
});

const Message = mongoose.model("Message", messageSchema);

export default Message;
