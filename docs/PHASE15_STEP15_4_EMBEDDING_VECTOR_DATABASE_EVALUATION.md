# MetroSangam — Phase 15, Step 15.4
## Embedding and Vector Database Evaluation

**Status:** Research only; no embeddings, indexes, SDKs, database changes or live provider calls. **Verified:** 2026-12-12.

## Embedding candidates

| Candidate | Exact ID | Dimensions/input | Multilingual fit | Status |
|---|---|---|---|---|
| Gemini | Current Gemini Embedding ID must be confirmed at implementation. | Exact dimension, configurable dimension, max input and batch semantics are unverified here. | Candidate for English/Hindi/Hinglish; quality unmeasured. | Same-vendor convenience; recheck model catalogue/pricing/privacy. |
| OpenAI | `text-embedding-3-small` (alternative `text-embedding-3-large`) | Official docs state configurable overall size and token billing; exact default/max values must be recorded at implementation. | Official docs describe improved multilingual performance; corpus quality unmeasured. | Mature API path; separate generation provider is acceptable. |
| Self-hosted | `BAAI/bge-m3` | 1024 dimensions; 8192 sequence length; dense, sparse and multi-vector modes documented. | Multilingual candidate; Hindi quality unmeasured. | Requires serving, capacity, patching, observability and license review. |

Sources checked 2026-12-12: <https://ai.google.dev/gemini-api/docs/pricing/>, <https://developers.openai.com/api/docs/guides/embeddings>, <https://developers.openai.com/api/docs/models/all>, <https://huggingface.co/BAAI/bge-m3>.

## Embedding rules

- Use one model/version, preprocessing, dimension and normalization policy for compatible document/query vectors.
- Store provider, exact model, dimension, similarity metric, normalization, chunker version, source checksum, language and generated-at timestamp.
- Treat a model/dimension change as a new index version and controlled re-index, not an in-place overwrite.
- Cosine similarity with normalized vectors is the default design choice unless evidence supports another metric; it is not a measured claim.
- Batch work must be bounded, resumable, idempotent, rate-limit aware and backend-only.

## Vector database comparison

| Option | Architecture fit | Search/filter/index | Operations/cost |
|---|---|---|---|
| MongoDB Atlas Vector Search | Best fit if current MongoDB deployment supports feature, plan and region. | Official docs describe `$vectorSearch`, pre-filtering, ANN and ENN. Current project support is unverified. | One data platform; backups, security and plan limits need account verification. |
| Qdrant | Strong dedicated-vector alternative. | Vector search and payload filters documented; exact index/quantization requires benchmark. | Separate service, backup, auth and monitoring; managed/self-hosted costs unverified. |
| PostgreSQL + pgvector | Conditional on a PostgreSQL platform decision; no current repository evidence. | Official extension supports vector similarity and approximate indexes. | Relational operations/migrations/index builds require ownership; cost unverified. |
| Local alternative | Local Qdrant or in-process ANN for fixtures only. | Useful for deterministic contract tests. | Low setup, weak durability/HA; no production recommendation. |

Sources checked 2026-12-12: Atlas <https://www.mongodb.com/products/platform/atlas-vector-search/getting-started>, Qdrant <https://qdrant.tech/documentation/search/search/>, pgvector <https://github.com/pgvector/pgvector>. Current MetroSangam Atlas feature/plan/region support was not changed or live-tested and is **UNVERIFIED**.

## Vector decision matrix

| Criterion | Weight | Atlas | Qdrant | pgvector | Basis |
|---|---:|---:|---:|---:|---|
| Existing architecture compatibility | 25 | 5 | 3 | 2 | Current repository is MongoDB-oriented. |
| Semantic search/filter capability | 20 | 4 | 4 | 4 | Official feature docs; workload unmeasured. |
| Security/backup/operations | 20 | 4 | 3 | 3 | Managed Atlas is attractive; details need verification. |
| Cost/control | 15 | — | — | — | Environment/corpus dependent. |
| Node compatibility | 10 | 4 | 4 | 4 | Viable paths; versions unselected. |
| Development simplicity | 10 | 4 | 3 | 3 | Atlas avoids a new platform if available. |
| Scored fit subtotal | 100 | 4.25 | 3.35 | 3.15 | Excludes unscored cost; not a benchmark. |

## Recommendation and gates

Prefer **MongoDB Atlas Vector Search** provisionally, subject to a non-mutating plan/region check for `$vectorSearch`, filters, backups and security. Keep Qdrant as dedicated-vector fallback and pgvector only if PostgreSQL becomes standard. Use local only for fixtures.

Reuse the 60-query corpus for Recall@K, Precision@K, MRR/nDCG where useful, language slices, filter correctness, empty-result/abstention and rebuild consistency. No live embedding/vector benchmark was run. A future index manifest records model/version, dimensions, metric, normalization, chunker, source/evaluation checksum, index type, filter schema, build timestamp and status; build side-by-side, validate, switch atomically and retain rollback.
