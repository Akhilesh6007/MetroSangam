export class AiError extends Error {
  constructor(message, status = 503, code = "AI_UNAVAILABLE", cause) {
    super(message);
    this.name = "AiError";
    this.status = status;
    this.code = code;
    this.cause = cause;
  }
}

export function normalizeProviderError(error) {
  if (error?.name === "AbortError") return new AiError("AI request timed out or was cancelled", 504, "AI_TIMEOUT", error);
  const status = Number(error?.status || error?.statusCode);
  if (status === 429) return new AiError("AI provider rate limit reached", 429, "AI_RATE_LIMIT", error);
  return new AiError("AI provider is temporarily unavailable", 503, "AI_PROVIDER_ERROR", error);
}
