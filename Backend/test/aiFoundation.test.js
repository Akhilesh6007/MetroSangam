import test from "node:test";
import assert from "node:assert/strict";

import { getAiConfig, getAiStatus } from "../src/ai/config.js";
import { createProvider } from "../src/ai/providers/geminiProvider.js";
import { createEmbeddingProvider } from "../src/ai/providers/embeddingProvider.js";
import { cosineSimilarity } from "../src/ai/knowledge/vectorSearch.js";
import { splitIntoChunks } from "../src/ai/knowledge/ingestionService.js";
import { extractPair, inferTools } from "../src/ai/tools/toolRegistry.js";
import { isVerifiedSourceUrl } from "../src/ai/knowledge/verifiedSources.js";

test("AI is disabled by default and status does not expose secrets", () => {
  const previous = process.env.AI_ENABLED;
  delete process.env.AI_ENABLED;
  const status = getAiStatus();
  assert.equal(status.state, "disabled");
  assert.equal(Object.hasOwn(status, "geminiApiKey"), false);
  process.env.AI_ENABLED = previous;
});

test("mock provider returns deterministic grounded response", async () => {
  const previous = { AI_ENABLED: process.env.AI_ENABLED, AI_PROVIDER: process.env.AI_PROVIDER };
  process.env.AI_ENABLED = "true";
  process.env.AI_PROVIDER = "mock";
  const provider = createProvider(getAiConfig());
  const result = await provider.generate({
    question: "route",
    toolResults: [{ name: "findMetroRoute", data: { sourceStation: "AIIMS", destinationStation: "Hauz Khas", stops: 2, metroLines: ["Yellow Line"] } }],
  });
  assert.match(result.text, /AIIMS to Hauz Khas/);
  assert.equal(result.structuredResponse.type, "route");
  Object.entries(previous).forEach(([key, value]) => { if (value === undefined) delete process.env[key]; else process.env[key] = value; });
});

test("mock embeddings are normalized and dimensionally stable", async () => {
  const provider = createEmbeddingProvider({ provider: "mock", embeddingDimensions: 16 });
  const [first, second] = await provider.embedTexts(["metro", "metro"]);
  assert.equal(first.length, 16);
  assert.deepEqual(first, second);
  assert.ok(Math.abs(cosineSimilarity(first, first) - 1) < 0.000001);
});

test("tool inference recognizes routes, station questions and knowledge", () => {
  assert.deepEqual(extractPair("Please route from Hauz Khas to Rajiv Chowk"), ["Hauz Khas", "Rajiv Chowk"]);
  assert.equal(inferTools("route from Hauz Khas to Rajiv Chowk")[0].name, "findMetroRoute");
  assert.equal(inferTools("Is Rajiv Chowk accessible?")[0].name, "getStationDetails");
  assert.equal(inferTools("What are the luggage rules?")[0].name, "searchMetroKnowledge");
});

test("chunking preserves content with bounded overlap", () => {
  const chunks = splitIntoChunks(Array.from({ length: 2100 }, (_, index) => `word${index}`).join(" "), 900, 120);
  assert.ok(chunks.length >= 2);
  assert.match(chunks[0], /word0/);
  assert.match(chunks.at(-1), /word2099/);
});

test("verified knowledge sources use the explicit allowlist", () => {
  assert.equal(isVerifiedSourceUrl("https://delhimetrorail.com/station/ABC"), true);
  assert.equal(isVerifiedSourceUrl("https://example.com/fake-metro-policy"), false);
});
