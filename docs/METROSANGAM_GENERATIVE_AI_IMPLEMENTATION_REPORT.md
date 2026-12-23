# MetroSangam Generative AI Implementation Report

**Date:** 2026-12-12  
**Repository:** C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam  
**Verdict:** **CONDITIONALLY PASSED**

The working AI foundation, authenticated Copilot API, deterministic mock path, knowledge ingestion/retrieval components, frontend Copilot UI, tests and security remediation are implemented. Production readiness remains conditional because no authorized MongoDB development database, Gemini key, Atlas index or live-provider smoke test was available, and the upgraded MongoDB test dependency attempted an 881 MB binary download during the full suite.

## A. Overall verdict

**CONDITIONALLY PASSED.** Code and mock paths are implemented; automated non-database regression and frontend verification passed. Live provider, real database persistence, Atlas retrieval, browser E2E and deployment verification remain unverified.

## B. Milestone A–K acceptance matrix

| Milestone | Result | Evidence / limitation |
|---|---|---|
| A Baseline/security | PASS | Baseline commit a3fc241; targeted audits now 0 vulnerabilities; real env files ignored. |
| B AI foundation/LLM | PASS with live-provider gate | Gemini adapter, mock provider, config, status and errors implemented. |
| C Conversation API/database | IMPLEMENTED; DB UNVERIFIED | Models/routes/controllers implemented; no authorized MongoDB run. |
| D Copilot frontend | PASS | Lint/build passed; authenticated dashboard entry and responsive chat UI added. |
| E Tools/matching | IMPLEMENTED; integration unverified | Bounded server-side route/station/buddy/knowledge tools implemented. |
| F Knowledge registry | IMPLEMENTED; production ingest unverified | HTTPS allowlist and metadata model added; no real source was ingested. |
| G Processing/embeddings | IMPLEMENTED; live embeddings unverified | TXT/MD/JSON ingestion, chunking, mock/Gemini adapter, version metadata. |
| H Atlas vector search | IMPLEMENTED; Atlas unverified | $vectorSearch adapter and local exact-cosine fallback. |
| I RAG pipeline | IMPLEMENTED; DB/provider unverified | Query embedding, retrieval, grounding context, citations and abstention path. |
| J Security/evaluation | PARTIAL | Unit/security coverage added; live 60-query evaluation not run. |
| K Browser/production | BLOCKED | No browser E2E/live deployment or authorized production-like environment. |

## C. Actual implemented functionality

- Optional AI status endpoint distinguishing disabled, unconfigured and available states.
- Gemini provider adapter using the official SDK, configurable model/timeouts/output limits and normalized errors.
- Deterministic mock generation and embedding providers for safe automated tests.
- Authenticated, user-owned conversations with bounded history, pagination and deletion.
- Secure server-side tool registry for route planning, station details, travel-buddy lookup and knowledge search.
- Controlled knowledge ingestion CLI, checksum/version metadata, chunking and embedding persistence.
- In-memory exact cosine retrieval for development/tests and an Atlas Vector Search aggregation adapter.
- Grounded responses with source metadata and refusal when evidence is unavailable.
- React Copilot with history, route/station/buddy cards and source links.

## D. Changed and created application files

Backend additions include the AI config/errors, provider adapters, conversation/knowledge models, vector search, ingestion, source allowlist, tool registry, chat service, controller, route, ingestion CLI and AI tests. Existing app, environment example and package files were updated.

Frontend additions include the AI Copilot component; the API client, dashboard navigation and frontend environment example were updated.

## E. Dependency changes

- Added official @google/genai 3.9.0.
- Updated mongoose to 9.13.4.
- Updated mongodb-memory-server to 12.0.0.
- Added backend ws override ^8.23.1.
- Added frontend minimatch override ^11.0.12.
- Lockfiles were regenerated with package-lock-only and ignore-scripts.

## F. Git baseline verification

Created local root baseline commit a3fc241 on existing feature/generative-ai. No remote push occurred. Environment files, node_modules, builds and coverage remain ignored. Secret-pattern scan found no candidate API keys, private keys or credentialed MongoDB URIs in non-secret files.

## G. Security vulnerability remediation

Backend audit changed from 6 advisories (3 critical, 2 high, 1 moderate) to 0 vulnerabilities after targeted MongoDB, test-server and websocket updates. Frontend audit changed from 1 low minimatch advisory to 0 vulnerabilities after the targeted override. No force audit fix was used.

## H. AI provider and exact model

Configured production candidate: Google Gemini API, gemini-2.5-flash. Provider remains disabled by default. Gemini live availability, quota, account terms and smoke behavior were not verified because no authorized API key was used.

## I. Embedding model and dimensions

Configurable candidate: gemini-embedding-001, default dimension 768, with deterministic mock-embedding-v1 for tests. No live embedding was generated; exact provider dimension compatibility must be revalidated before production.

## J. Vector database integration status

MongoDB Atlas Vector Search adapter is implemented with index name metro_knowledge_vector, model/dimension filters, verified-document filtering and score thresholding. AI_VECTOR_MODE=memory is the safe default. Atlas index creation and real retrieval are not verified.

## K. AI API endpoints

- GET /api/ai/status
- POST /api/ai/chat
- POST /api/ai/conversations
- GET /api/ai/conversations
- GET /api/ai/conversations/:id
- DELETE /api/ai/conversations/:id

All conversation/chat endpoints require existing JWT middleware. Chat is rate-limited to 30 requests/minute and bounded to 2,000 characters.

## L. Frontend implementation summary

The authenticated dashboard now exposes an AI Copilot tab with conversation history, new conversation, deletion confirmation, message composer, loading/cancel controls, service status, route/station/buddy cards, citations, suggestions and responsive layout.

## M. Tool-calling implementation results

Server-side tools are bounded, allowlisted, authorization-aware and read-only. Route results reuse the existing authoritative route algorithm; buddy explanations reuse existing matching output. Arbitrary database queries, shell execution, URL fetching and write actions are not exposed.

## N. RAG implementation and source registry

The registry allowlists official DMRC URL prefixes for verified ingestion. Ingestion stores checksum, source, version, retrieval date and verification status; chunk records store model/dimension metadata. Retrieval filters inactive/unverified documents and validates model/dimension compatibility. No real DMRC document was ingested because no authorized database/provider run was performed.

## O. Backend unit and integration test results

- Baseline before implementation: 130 passed, 0 failed.
- New AI/foundation and status tests: 8 passed, 0 failed.
- Non-download-dependent regression suite after implementation: 121 passed, 0 failed.
- JavaScript syntax checks: 45 files passed, 0 failed.
- Full npm test was started but stopped when mongodb-memory-server began downloading MongoDB 8.3.16 (881.7 MB). No test failure was reported.

## P. Frontend lint and build results

- npm run lint: passed.
- npm run build: passed, 135 modules transformed.
- Build output: 580.90 kB minified JS / 171.87 kB gzip; existing large-chunk warning remains.

## Q. Browser and end-to-end test results

Not run. Browser-level authenticated testing requires a running backend, authorized development MongoDB and seeded user/session data. The UI is build-verified only.

## R. Mock-provider test results

Passed deterministic mock generation, normalized deterministic embeddings, route/station/knowledge intent inference, chunking, status behavior and unauthenticated chat rejection. The mock provider is explicit (AI_PROVIDER=mock) and never silently selected for Gemini production mode.

## S. Real-provider smoke-test results

**NOT RUN.** No Gemini API key was used and no paid request, account, billing activation or external inference was performed.

## T. AI evaluation metrics

No live quality, latency, Recall@K, Precision@K, citation correctness, English/Hindi/Hinglish or 60-query evaluation scores are claimed. The evaluation plan remains in Phase 15.3 and is ready for a credentialed test environment.

## U. Remaining vulnerabilities and security blockers

Dependency audits are clean. Remaining security blockers are operational: provider privacy/DPA approval, secret management, tenant/role verification in a real database, prompt-injection evaluation, Atlas security/index review, budget controls and live failure/timeout testing.

## V. Local setup and run commands

Backend:

~~~powershell
cd "C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam\Backend"
npm install
Copy-Item .env.example .env
npm test
npm run start
~~~

Frontend:

~~~powershell
cd "C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam\Frontend\MetroSangam"
npm install
Copy-Item .env.example .env.local
npm run dev
~~~

Knowledge ingestion:

~~~powershell
cd "C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam\Backend"
npm run ingest:knowledge -- .\path\to\approved.md dmrc-passenger-information "DMRC passenger information" https://delhimetrorail.com/
~~~

## W. Required environment variables

Backend variables: NODE_ENV, PORT, MONGO_URI, ACCESS_TOKEN_SECRET, ACCESS_TOKEN_EXPIRY, REFRESH_TOKEN_SECRET, REFRESH_TOKEN_EXPIRY, FRONTEND_URL, AI_ENABLED, AI_PROVIDER, AI_MODEL, AI_EMBEDDING_MODEL, AI_EMBEDDING_DIMENSIONS, GEMINI_API_KEY, AI_REQUEST_TIMEOUT_MS, AI_MAX_INPUT_TOKENS, AI_MAX_OUTPUT_TOKENS, AI_MAX_TOOL_CALLS and AI_VECTOR_MODE. Values remain redacted; use Backend/.env.example.

Frontend variable: VITE_API_BASE_URL. Never place GEMINI_API_KEY in frontend environment variables.

## X. Remaining user actions and credentials

Provide an authorized development MONGO_URI, a Gemini API key only if live verification is desired, an Atlas Vector Search index/plan, and approval for bounded live requests. Do not use production commuter data for evaluation.

## Y. Known limitations

PDF extraction is intentionally not enabled; ingestion currently accepts TXT, Markdown and JSON. Atlas is not live-tested. Conversation persistence and browser E2E are not verified against a real database. Provider-native tool-call behavior is not live-verified. The existing partial metro network and reference-only station facilities remain authoritative limitations.

## Z. Final feature readiness matrix

| Feature | Implemented | Automated tests | Browser verified | Live provider | Deployment ready | State |
|---|---|---|---|---|---|---|
| AI Copilot API | Yes | Mock/unit/security paths passed | No | No | No | Conditional |
| AI Copilot UI | Yes | Lint/build passed | No | No | No | Conditional |
| Route tool | Yes | Deterministic route regression passed | No | No | No | Conditional |
| Buddy tool | Yes | Existing matching regression passed | No | No | No | Conditional |
| Knowledge ingestion | Yes | Chunk/allowlist tests passed | No | No | No | Conditional |
| Semantic retrieval | Yes | Cosine/provider unit path passed | No | No | No | Conditional |
| Atlas Vector Search | Adapter only | Not against Atlas | No | No | No | Blocked on environment |
| Grounded RAG | Yes, orchestration implemented | Mock path only | No | No | No | Conditional |
