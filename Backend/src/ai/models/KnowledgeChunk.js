import mongoose from "mongoose";
const schema = new mongoose.Schema({
  document: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeDocument", required: true, index: true },
  chunkId: { type: String, required: true, trim: true, maxlength: 180 },
  text: { type: String, required: true, trim: true, maxlength: 12000 },
  embedding: { type: [Number], required: true },
  embeddingProvider: { type: String, required: true },
  embeddingModel: { type: String, required: true },
  embeddingDimensions: { type: Number, required: true, min: 1 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  active: { type: Boolean, default: true, index: true },
}, { timestamps: true });
schema.index({ document: 1, chunkId: 1 }, { unique: true });
schema.index({ embeddingModel: 1, embeddingDimensions: 1, active: 1 });
export default mongoose.model("KnowledgeChunk", schema);
