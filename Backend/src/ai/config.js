const integerEnv = (name, fallback, min, max) => {
  const value = Number(process.env[name] ?? fallback);
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
};

export function getAiConfig() {
  const provider = String(process.env.AI_PROVIDER || "gemini").toLowerCase();
  return {
    enabled: String(process.env.AI_ENABLED || "false").toLowerCase() === "true",
    provider,
    embeddingProvider: String(process.env.AI_EMBEDDING_PROVIDER || provider).toLowerCase(),
    model: process.env.AI_MODEL || "gemini-3.5-flash-lite",
    embeddingModel: process.env.AI_EMBEDDING_MODEL || "gemini-embedding-001",
    embeddingDimensions: integerEnv("AI_EMBEDDING_DIMENSIONS", 768, 8, 3072),
    requestTimeoutMs: integerEnv("AI_REQUEST_TIMEOUT_MS", 30000, 1000, 120000),
    maxInputTokens: integerEnv("AI_MAX_INPUT_TOKENS", 4000, 256, 20000),
    maxOutputTokens: integerEnv("AI_MAX_OUTPUT_TOKENS", 1000, 64, 8000),
    maxToolCalls: integerEnv("AI_MAX_TOOL_CALLS", 4, 0, 10),
    vectorMode: process.env.AI_VECTOR_MODE || "memory",
    vectorIndexName: process.env.AI_VECTOR_INDEX_NAME || "metro_knowledge_vector",
    geminiApiKey: process.env.GEMINI_API_KEY || "",
  };
}

export function getAiStatus() {
  const config = getAiConfig();
  const configured = config.provider === "mock" || Boolean(config.geminiApiKey);
  return {
    enabled: config.enabled,
    provider: config.provider,
    model: config.model,
    embeddingModel: config.embeddingModel,
    vectorMode: config.vectorMode,
    state: !config.enabled ? "disabled" : !configured ? "unconfigured" : "available",
    retrieval: config.vectorMode === "atlas" ? "atlas-configured" : "memory",
  };
}
