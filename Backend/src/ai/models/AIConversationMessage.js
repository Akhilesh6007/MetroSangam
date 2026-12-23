import mongoose from "mongoose";
const schema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: "AIConversation", required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true, trim: true, maxlength: 12000 },
  structuredResponse: { type: mongoose.Schema.Types.Mixed, default: null },
  sourceReferences: { type: [mongoose.Schema.Types.Mixed], default: [] },
  toolCalls: { type: [mongoose.Schema.Types.Mixed], default: [] },
  usage: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });
schema.index({ conversation: 1, createdAt: 1, _id: 1 });
export default mongoose.model("AIConversationMessage", schema);
