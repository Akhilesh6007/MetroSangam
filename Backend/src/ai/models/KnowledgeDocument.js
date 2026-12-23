import mongoose from "mongoose";
const schema = new mongoose.Schema({
  identifier: { type: String, required: true, trim: true, maxlength: 180 },
  title: { type: String, required: true, trim: true, maxlength: 240 },
  sourceOrganization: { type: String, required: true, trim: true, maxlength: 180 },
  sourceUrl: { type: String, required: true, trim: true, match: /^https:\/\// },
  publicationDate: { type: Date, default: null },
  retrievedAt: { type: Date, default: Date.now, required: true },
  version: { type: String, required: true, trim: true, maxlength: 80 },
  verificationStatus: { type: String, enum: ["verified", "fixture", "unverified"], default: "unverified", index: true },
  checksum: { type: String, required: true, match: /^[a-f0-9]{64}$/ },
  active: { type: Boolean, default: true, index: true },
  contentType: { type: String, required: true, maxlength: 80 },
  chunkCount: { type: Number, default: 0, min: 0 },
}, { timestamps: true });
schema.index({ identifier: 1, version: 1 }, { unique: true });
export default mongoose.model("KnowledgeDocument", schema);
