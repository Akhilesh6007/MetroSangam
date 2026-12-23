import mongoose from "mongoose";
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, trim: true, maxlength: 120, default: "New MetroSangam conversation" },
  lastMessageAt: { type: Date, default: Date.now, index: true },
  messageCount: { type: Number, default: 0, min: 0 },
}, { timestamps: true });
schema.index({ user: 1, updatedAt: -1, _id: -1 });
export default mongoose.model("AIConversation", schema);
