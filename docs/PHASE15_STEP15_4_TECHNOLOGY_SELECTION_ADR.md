# ADR — Phase 15, Step 15.4 Technology Selection

**Status:** Provisional architecture decision; implementation deferred. **Date:** 2026-12-12.

## Context

MetroSangam has a Node/Express backend, React/Vite frontend, MongoDB-oriented persistence, no AI/RAG runtime, and Phase 15.2–15.3 requirements for grounded answers, provenance, read-only tools, tenant authorization, privacy, observability, abstention and reproducibility.

## Decision

1. **LLM:** Gemini API, exact `gemini-2.5-flash`, behind a provider-neutral adapter. OpenAI is fallback; Groq is measured latency/cost alternative.
2. **Embeddings:** Gemini Embedding only after exact current model ID, dimensions, limits, pricing and Hindi/Hinglish score are verified. If gates fail, use OpenAI `text-embedding-3-small`; self-hosted alternative `BAAI/bge-m3`.
3. **Vector:** MongoDB Atlas Vector Search if a non-mutating plan/region check confirms `$vectorSearch`, filters, backups and security. Qdrant is fallback; pgvector is conditional on PostgreSQL adoption.
4. **Orchestration:** Native provider SDK plus a small custom adapter initially, not LangChain.js.

This preserves the current Node/MongoDB shape, minimizes dependencies, keeps generation and embeddings replaceable, and creates an explicit evaluation seam. It does not claim Gemini is more accurate, faster or better for Hindi/Hinglish; those are unmeasured.

## Orchestration comparison

| Option | Advantages | Costs/risks | Decision |
|---|---|---|---|
| Native SDK + custom adapter | Small dependency surface; direct features; explicit retries, authorization, logs and tests. | Team owns normalization and migration code. | **Selected initially.** |
| LangChain.js | Integrations, prompt/retrieval abstractions and ecosystem. | More dependencies, abstraction/version churn and possible security-boundary opacity. | Defer until complexity justifies it. |

Official sources checked 2026-12-12: <https://docs.langchain.com/oss/javascript/langchain/overview> and <https://www.mongodb.com/docs/atlas/ai-integrations/langchain-js/>.

## Conceptual adapter contract

The future boundary supports generation, tool calls, structured responses, embeddings, timeout/cancellation, bounded retries, normalized usage, redacted errors, refusal/abstention, model metadata and trace correlation. Provider/model are configuration, never user input. Vector repositories support top-K, filters, thresholds, provenance, index version and empty-result semantics.

## Deferred/rejected alternatives

Direct provider calls in route handlers are rejected for duplicated policy and weak testability. LangChain.js is deferred because there is currently no RAG/tool graph. A local model is deferred because capacity, license, quality, latency and operations evidence is absent. Qdrant/pgvector are deferred while MongoDB remains the platform direction.

## Consequences and gates

The initial design lowers dependency risk and clarifies security, but MetroSangam owns adapter and retrieval lifecycle code and must test provider differences. Before implementation: terms/DPA/privacy review; exact IDs; quotas/prices; Atlas capability; 60-query quality; Recall@K/Precision@K and multilingual slices; tool authorization/injection tests; timeout/failure tests; dependency/license/security review; budget alerts; and a no-secret canary.

No package, lockfile, environment, schema, source or deployment change is authorized by this ADR. Revisit on deprecation, terms/pricing change, quality failure, Atlas failure or workload growth.
