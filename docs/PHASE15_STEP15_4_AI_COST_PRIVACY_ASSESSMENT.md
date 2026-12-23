# MetroSangam — Phase 15, Step 15.4
## AI Cost, Privacy, and Security Assessment

**Status:** Hypothetical planning only. No paid calls, accounts, private commuter data, embeddings, hosting or live inference were used. **Verified:** 2026-12-12.

## Workload model

Assumptions: 10/100/1000 users, 5 requests per user per day, 30 days, 2,000 input and 500 output tokens/request. This excludes tool loops, retries, cache effects, moderation, RAG-document tokens, embedding volume, taxes and hosting.

| Scenario | Requests/month | Input tokens | Output tokens |
|---|---:|---:|---:|
| A: 10 users | 1,500 | 3,000,000 | 750,000 |
| B: 100 users | 15,000 | 30,000,000 | 7,500,000 |
| C: 1,000 users | 150,000 | 300,000,000 | 75,000,000 |

## Published-price illustration

Using the official `gemini-2.5-flash` standard paid rates observed 2026-12-12 — $0.30/1M input and $2.50/1M output — the illustrative generation totals are:

| Scenario | Input | Output | Total |
|---|---:|---:|---:|
| A | $0.90 | $1.875 | **$2.775/month** |
| B | $9.00 | $18.75 | **$27.75/month** |
| C | $90.00 | $187.50 | **$277.50/month** |

Source: <https://ai.google.dev/gemini-api/docs/pricing/> checked 2026-12-12. This is not an invoice. Tool loops, reasoning, retrieved context, retries, safety calls and fallbacks increase usage. OpenAI selected-model prices, Groq prices, account tier, quota and regional billing were not used here; recheck <https://developers.openai.com/api/docs/pricing> and <https://console.groq.com/docs/rate-limits>.

## Embedding/vector/hosting costs

No corpus size or refresh frequency was supplied, so these costs cannot be honestly calculated. Implementation must record document count, average chunk tokens, changed chunks/month, query embeddings/day, batches, retries, retention, vector storage, index builds, backups, egress, compute, logs and monitoring. Atlas/Qdrant/pgvector hosting is environment-specific and **UNVERIFIED**.

## Privacy assessment

| Option | Evidence/status | Required control |
|---|---|---|
| Gemini | Pricing page distinguishes free/paid product-improvement treatment; exact terms/DPA/region need confirmation. | No private data in evaluation; legal/DPA approval before production. |
| OpenAI | Data-control guide says API data is not used to train/improve by default and documents abuse-monitoring retention/exceptions. | Server-side key; confirm retention controls/DPA. |
| Groq | Retention/training/product-improvement terms not verified in this review. | Treat as unapproved for private data until review. |
| Local model | Data can remain controlled, but operator owns logs, backups, patching, supply chain and capacity. | Possible privacy fallback; not selected without evidence. |
| Vector store | Vectors and provenance may be sensitive derived data. | Encryption, least privilege, tenant filters, retention/deletion and audit logs. |

Sources checked 2026-12-12: <https://developers.openai.com/api/docs/guides/your-data> and <https://ai.google.dev/gemini-api/docs/pricing/>. Groq terms remain **UNVERIFIED**.

## Required controls

Keep keys backend-only; authenticate/authorize before tools; initial tools are read-only; treat user text, retrieved text, tool outputs and provider responses as untrusted; redact identifiers; enforce tenant filters in the data layer; use deadlines, cancellation, bounded retries, circuit breaking, request IDs, redacted logs, spend alerts, quotas and deletion controls. Review provider terms, DPA, subprocessors, residency, breach notice, deletion, audit and model-improvement settings.

Set monthly hard budget, per-user quota, request token ceiling, maximum tool loop, retry count and fallback ceiling. Alert at 50/75/90/100%. Never silently switch to an unapproved provider for private data.

## Decision

The Gemini illustration is economically plausible for the hypothetical volume, but it does not establish total cost or suitability. Privacy approval, terms, corpus math, vector hosting cost and runtime usage monitoring remain open gates.
