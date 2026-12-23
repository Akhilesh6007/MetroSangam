import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import KnowledgeDocument from "../models/KnowledgeDocument.js";
import KnowledgeChunk from "../models/KnowledgeChunk.js";
import { getAiConfig } from "../config.js";
import { createEmbeddingProvider } from "../providers/embeddingProvider.js";
import { isVerifiedSourceUrl } from "./verifiedSources.js";

function splitIntoChunks(text, size = 900, overlap = 120) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const chunks = [];
  for (let start = 0; start < words.length; start += Math.max(1, size - overlap)) {
    const value = words.slice(start, start + size).join(" ").trim();
    if (value) chunks.push(value);
    if (start + size >= words.length) break;
  }
  return chunks;
}

export async function ingestKnowledgeText({ identifier, title, sourceOrganization, sourceUrl, version, text, verificationStatus = "fixture", contentType = "text/plain" }) {
  if (!/^https:\/\//.test(sourceUrl)) throw new Error("Only HTTPS source URLs are allowed");
  if (verificationStatus === "verified" && !isVerifiedSourceUrl(sourceUrl)) throw new Error("Source URL is not on the verified Metro allowlist");
  if (!text || text.trim().length < 10) throw new Error("Knowledge content is empty");
  const config = getAiConfig();
  const provider = createEmbeddingProvider(config);
  if (!provider) throw new Error("Embedding provider is not configured");
  const checksum = crypto.createHash("sha256").update(text).digest("hex");
  const chunks = splitIntoChunks(text);
  const embeddings = await provider.embedTexts(chunks);
  const document = await KnowledgeDocument.findOneAndUpdate(
    { identifier, version }, { $set: { identifier, title, sourceOrganization, sourceUrl, version, checksum, verificationStatus, contentType, active: true, chunkCount: chunks.length, retrievedAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  await KnowledgeChunk.deleteMany({ document: document._id });
  await KnowledgeChunk.insertMany(chunks.map((chunk, index) => ({
    document: document._id, chunkId: `${identifier}:${version}:${index + 1}`, text: chunk, embedding: embeddings[index],
    embeddingProvider: provider.name, embeddingModel: provider.model, embeddingDimensions: provider.dimensions,
    metadata: { title, sourceUrl, chunkIndex: index }, active: true,
  })));
  return { document, chunkCount: chunks.length };
}

export async function ingestKnowledgeFile(filePath, metadata) {
  const extension = path.extname(filePath).toLowerCase();
  if (![".txt", ".md", ".json"].includes(extension)) throw new Error("Supported ingestion formats are TXT, Markdown and JSON");
  const raw = await fs.readFile(filePath, "utf8");
  const text = extension === ".json" ? JSON.stringify(JSON.parse(raw)) : raw;
  return ingestKnowledgeText({ ...metadata, text, contentType: extension.slice(1) });
}

export { splitIntoChunks };
