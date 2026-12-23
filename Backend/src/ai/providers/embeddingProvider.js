import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { normalizeProviderError } from "../errors.js";

function mockVector(text, dimensions) {
  const output = [];
  let seed = crypto.createHash("sha256").update(text).digest();
  for (let index = 0; index < dimensions; index += 1) {
    if (index % seed.length === 0) seed = crypto.createHash("sha256").update(seed).digest();
    output.push((seed[index % seed.length] / 127.5) - 1);
  }
  const norm = Math.sqrt(output.reduce((sum, value) => sum + value * value, 0)) || 1;
  return output.map((value) => value / norm);
}

function normalizeVector(values) {
  const norm = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  if (!Number.isFinite(norm) || norm === 0) throw new Error("Embedding vector is not normalizable");
  return values.map((value) => value / norm);
}

export function createEmbeddingProvider(config) {
  const provider = config.embeddingProvider || config.provider;
  if (provider === "mock") return {
    name: "mock", model: "mock-embedding-v1", dimensions: config.embeddingDimensions,
    async embedTexts(texts) { return texts.map((text) => mockVector(text, config.embeddingDimensions)); },
  };
  if (provider !== "gemini" || !config.geminiApiKey) return null;
  const client = new GoogleGenAI({ apiKey: config.geminiApiKey });
  return {
    name: "gemini", model: config.embeddingModel, dimensions: config.embeddingDimensions,
    async embedTexts(texts, signal) {
      try {
        const results = [];
        for (const text of texts) {
          const response = await client.models.embedContent({
            model: config.embeddingModel, contents: text,
            config: { outputDimensionality: config.embeddingDimensions },
            requestOptions: { signal },
          });
          const values = response.embeddings?.[0]?.values;
          if (!Array.isArray(values) || values.length !== config.embeddingDimensions) throw new Error("Embedding dimension mismatch");
          results.push(normalizeVector(values));
        }
        return results;
      } catch (error) {
        throw normalizeProviderError(error);
      }
    },
  };
}
