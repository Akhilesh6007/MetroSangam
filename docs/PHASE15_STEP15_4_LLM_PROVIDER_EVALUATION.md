# MetroSangam — Phase 15, Step 15.4
## LLM Provider Evaluation

**Status:** Research and decision support only. **Verified:** 2026-12-12 (Asia/Calcutta). No provider account, API key, SDK, live request, benchmark, or application implementation was used.

## Evaluation boundary

Phase 15.1–15.3 establish a Node/Express backend, React/Vite frontend, MongoDB-oriented persistence, read-only AI-tool intent, RAG provenance requirements, and a 60-query evaluation plan. There is no AI/RAG runtime in the repository. This document evaluates documented capabilities; quality, latency, quota, and Hindi/Hinglish claims are not measured.

## Candidates and official evidence

| Candidate | Identifier considered | Documented capabilities | Status |
|---|---|---|---|
| Google Gemini API | `gemini-2.5-flash` | Text generation, streaming, client-side function calling, official `@google/genai`, 1M context and published pricing. | Documented; recheck volatile catalogue/pricing. |
| Groq API | `llama-3.3-70b-versatile` candidate alias | Tool use, SSE streaming, JSON-schema structured output on supported models, rate-limit dimensions. | Documented; exact production ID and feature combinations need verification. |
| OpenAI API | `gpt-6.2-sol` current catalogue candidate | Responses/function calling, JSON-schema Structured Outputs, Node SDK, embeddings and data controls. | Catalogue documented; account availability and snapshot unverified. |
| Local/open-source | None selected | Offline evaluation option only; requires serving, safety, capacity and language tests. | Unverified; no model installed or run. |

Official sources checked 2026-12-12:

- Gemini pricing/context/data-use indication: <https://ai.google.dev/gemini-api/docs/pricing/>
- Gemini JavaScript SDK/function calling/streaming: <https://ai.google.dev/gemini-api/docs/get-started> and <https://ai.google.dev/gemini-api/docs/streaming>
- Groq tools/API/structured output/limits: <https://console.groq.com/docs/tool-use/overview>, <https://console.groq.com/docs/api-reference>, <https://console.groq.com/docs/structured-outputs>, <https://console.groq.com/docs/rate-limits>
- OpenAI catalogue/lifecycle/pricing: <https://developers.openai.com/api/docs/models/all>, <https://developers.openai.com/api/docs/deprecations>, <https://developers.openai.com/api/docs/pricing>
- OpenAI function calling/structured outputs/data controls: <https://developers.openai.com/api/docs/guides/function-calling>, <https://developers.openai.com/api/docs/guides/structured-outputs>, <https://developers.openai.com/api/docs/guides/your-data>

## Comparison

| Criterion | Gemini | Groq | OpenAI | Implication |
|---|---|---|---|---|
| Lifecycle | Stable IDs and deprecation page; recheck before release. | Catalogue changes; exact ID must be pinned. | Explicit deprecation/snapshot policy. | Store provider, model, snapshot/date, prompt version and fallback. |
| Generation/tools | Documented generation, streaming and function calling. | Documented tool use; app executes tools. | Documented function calling with JSON Schema. | Tools remain backend-only, read-only and authorized initially. |
| Structured output | Supported; exact endpoint limits are implementation-gated. | Supported on supported models, but current docs state streaming and tool use are not supported together with Structured Outputs. | JSON-schema constrained output; refusals/incomplete/errors still require handling. | Keep structured final response separate from tool-call turns. |
| Context/output | `gemini-2.5-flash` pricing page documents 1M context; output limit requires endpoint verification. | Model-specific limits unverified here. | Model-specific limits require selected snapshot verification. | Enforce token budgets, truncation and abstention. |
| English/Hindi/Hinglish | Unmeasured. | Unmeasured. | Unmeasured. | Use the shared 60-query corpus. |
| Quotas/free tier | Free and paid tiers documented; project quota unverified. | RPM/RPD/TPM/TPD/input/output dimensions documented; values account/model dependent. | Account/tier dependent. | Normalize quota errors and fail safely. |
| Privacy | Free/paid product-improvement distinction documented; terms/DPA need approval. | Retention/training terms unverified in this review. | API data not used to train/improve by default; abuse-monitoring retention documented. | No private data in evaluation; legal gate required. |
| Node/dependencies | Official `@google/genai`. | Compatible HTTP/OpenAI-style path; exact package unselected. | Official Node SDK. | No SDK added in Step 15.4. |
| Timeout/cancel/errors | Adapter must use deadlines, AbortSignal, bounded retries and redacted errors. | Same, with rate-limit-aware retry. | Same, including refusal/incomplete/error mapping. | Design only; not runtime verified. |
| Lock-in | Provider-specific schemas/tool semantics. | Compatibility helps migration but limits differ. | Strong ecosystem, proprietary semantics. | Keep generation and embedding independently configurable. |

## Weighted decision matrix

Scores are 1–5 only where documentation or architecture fit supports them; blank means unmeasured/unverified. Weights are required by Step 15.4.

| Criterion | Weight | Gemini | Groq | OpenAI | Basis |
|---|---:|---:|---:|---:|---|
| Security/privacy | 25 | 3 | — | 4 | OpenAI controls clearer; Gemini distinction documented; Groq unverified. |
| Accuracy/grounding | 20 | — | — | — | Must be measured. |
| Function calling reliability | 15 | 4 | 4 | 4 | Capability documented; reliability unmeasured. |
| Cost/usage | 15 | 4 | — | 3 | Published prices available for Gemini/OpenAI; Groq selected price unverified. |
| Hindi/Hinglish | 10 | — | — | — | Must be measured. |
| Node compatibility | 10 | 4 | 3 | 4 | Integration paths documented/available; versions unselected. |
| Latency | 5 | — | — | — | Must be measured in deployment region. |
| Scored subtotal | 100 | 2.25 | — | 2.65 | Scored weights only; not a final ranking. |

## Recommendation

Use **Gemini `gemini-2.5-flash` as the provisional first adapter** because current official evidence combines a Node SDK, streaming/function calling, large context and transparent pricing. Keep **OpenAI as the primary fallback candidate** after account/model availability and the 60-query quality/privacy gates. Keep Groq as a latency/cost candidate, with an explicit structured-output/tool/streaming compatibility test. Do not select a local model for production in this step.

The future backend boundary must support generation, tool calls, structured responses, embeddings, deadline/AbortSignal, bounded retries, normalized usage, redacted errors, model metadata, refusal and abstention. Tool execution belongs to the backend after authorization; retrieved text is untrusted context.

## Quality and lifecycle gates

Reuse the 60-query Step 15.3 dataset for routing/tool correctness, grounded station/line matching, English/Hindi/Hinglish, RAG facts/citations, prompt injection, unauthorized requests, abstention, provider timeout/rate-limit/failure and malformed structured output. Record Recall@K/Precision@K separately for retrieval. Pin model/snapshot, adapter, prompt, dataset checksum and provider-terms date. Re-run on deprecation or material model change.

Open items include exact live quotas, account pricing, regional availability, retention/DPA, current snapshot availability, endpoint output limits, Hindi/Hinglish quality, latency and tool-call failure rates. No runtime claim is made.
