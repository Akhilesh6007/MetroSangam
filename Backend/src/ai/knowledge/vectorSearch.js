import KnowledgeChunk from "../models/KnowledgeChunk.js";
import KnowledgeDocument from "../models/KnowledgeDocument.js";

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
  let dot = 0; let aa = 0; let bb = 0;
  for (let i = 0; i < a.length; i += 1) { dot += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa && bb ? dot / (Math.sqrt(aa) * Math.sqrt(bb)) : 0;
}

export async function searchKnowledge({ embedding, model, dimensions, limit = 5, threshold = 0.35, mode = "memory", indexName = "metro_knowledge_vector" }) {
  if (mode === "atlas") {
    const rows = await KnowledgeChunk.aggregate([
      { $vectorSearch: { index: indexName, path: "embedding", queryVector: embedding, numCandidates: Math.max(limit * 10, 50), limit, filter: { active: true, embeddingModel: model, embeddingDimensions: dimensions } } },
      { $project: { text: 1, metadata: 1, embeddingModel: 1, embeddingDimensions: 1, document: 1, score: { $meta: "vectorSearchScore" } } },
    ]);
    const documents = await KnowledgeDocument.find({ _id: { $in: rows.map((row) => row.document) }, active: true, verificationStatus: { $in: ["verified", "fixture"] } }).lean();
    const byId = new Map(documents.map((doc) => [String(doc._id), doc]));
    return rows.filter((row) => byId.has(String(row.document)) && row.score >= threshold).map((row) => ({ ...row, document: byId.get(String(row.document)) }));
  }
  const chunks = await KnowledgeChunk.find({ active: true, embeddingModel: model, embeddingDimensions: dimensions }).lean();
  const documents = await KnowledgeDocument.find({ _id: { $in: chunks.map((chunk) => chunk.document) }, active: true, verificationStatus: { $in: ["verified", "fixture"] } }).lean();
  const byId = new Map(documents.map((doc) => [String(doc._id), doc]));
  return chunks.map((chunk) => ({ ...chunk, document: byId.get(String(chunk.document)), score: cosineSimilarity(embedding, chunk.embedding) }))
    .filter((row) => row.document && row.score >= threshold)
    .sort((a, b) => b.score - a.score).slice(0, limit);
}

export { cosineSimilarity };
