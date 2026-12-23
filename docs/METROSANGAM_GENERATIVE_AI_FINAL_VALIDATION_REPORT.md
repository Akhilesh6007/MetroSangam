# MetroSangam — Phase 16.2 Final Validation Report

**Date:** 2026-12-12  
**Repository:** C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam  
**Verdict:** **CONDITIONALLY PASSED**

**Latest recheck:** 2026-12-12. The configured Gemini key is present but redacted. The persistent Backend/.env now contains the requested non-secret AI flags, and direct runtime verification reports enabled/Atlas retrieval. Live generation, normalized embeddings, Atlas retrieval, authenticated RAG, route planning, buddy lookup, insufficient-information handling and prompt-injection handling passed. Browser E2E was blocked by the in-app browser being unable to reach the sandbox-bound Vite host.

## A. Overall verdict

The MongoDB development integration is PASSED. The application and AI models connect to the restricted Atlas development database, ping successfully, persist synthetic conversations and knowledge records, enforce ownership isolation, and clean up test records. The requested live Gemini and Atlas Vector Search acceptance is BLOCKED because the local environment contains no live Gemini configuration and the development Atlas cluster currently has no vector search index. No live result is represented as passed.

## B. Previous implementation verification

The prior baseline commit is present as a3fc241 on feature/generative-ai. The Step 16 connection defect was confirmed: the old service required MONGO_URI, hardcoded database metrosangam, and ignored the configured MONGODB_URI development connection. It was corrected to prefer MONGODB_URI, support MONGO_URI fallback, and derive or accept an explicit database name.

## C. Gemini live integration results

LIVE GENERATION: PASSED for a minimal direct request to gemini-3.5-flash-lite and for authenticated chat requests. The runtime reports AI enabled, Gemini provider, gemini-3.5-flash-lite and Atlas retrieval. The key is present but never printed. The current Google API guidance identifies generateContent as legacy and points new integrations toward the Interactions API and its migration guide; the existing adapter remains on generateContent and should be migrated before production use.

## D. MongoDB connectivity and persistence results

Actual connection through the repository Mongoose service passed:

- Environment variable used: MONGODB_URI.
- Cluster host: cluster7.ivzuf3i.mongodb.net (credentials omitted).
- Connected database: metrosangam_ai_dev.
- Database ping: 1.
- Read-only access check against metrosangam: denied by Atlas.
- Synthetic conversation creation, message persistence, listing, ownership isolation and deletion: passed.
- Synthetic knowledge document/chunk persistence and exact-cosine retrieval: passed.
- Synthetic records were cleaned up after verification.

## E. Atlas vector index and retrieval results

No Atlas vector index was created, per instruction. The exact required configuration matching the current implementation is:

~~~json
{
  "collectionName": "knowledgechunks",
  "indexName": "metro_knowledge_vector",
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" },
    { "type": "filter", "path": "active" },
    { "type": "filter", "path": "embeddingModel" },
    { "type": "filter", "path": "embeddingDimensions" }
  ]
}
~~~

Embedding configuration: provider gemini, model gemini-embedding-001, dimension 768, cosine similarity. A live call returned 768 values. The raw provider response was not unit-normalized; the repository defect was fixed so the application provider now normalizes the vector and the post-fix norm was 1.000000. The local development fallback uses exact cosine similarity and was verified with a synthetic vector scoring 1.

Read-only Atlas inspection found metro_knowledge_vector with status READY and this definition: vector path embedding, 768 dimensions, cosine similarity, filters active, embeddingModel and embeddingDimensions. Two real verified DMRC chunks are indexed. An actual Atlas $vectorSearch query passed with two results and scores 0.9103 and 0.8214. The retrieval adapter was exercised with mode atlas; local cosine fallback was not used.

## F. Verified Metro knowledge ingestion results

The verified-source registry and ingestion command were exercised with two authoritative DMRC Markdown documents: dmrc-faq-tickets-fare and dmrc-travel-advisory. Both stored as active, verificationStatus=verified, sourceOrganization=Delhi Metro Rail Corporation, with one chunk each. Real Gemini embeddings were generated and normalized to unit norm. Supported formats remain TXT, Markdown and JSON; PDF remains unimplemented.

## G. AI Copilot end-to-end results

Authenticated Express smoke test with an explicit mock provider passed:

- HTTP chat status: 200.
- Successful response: true.
- Conversation ID returned.
- Route tool dispatched.
- Two messages persisted.
- Conversation listed.
- Owned conversation deleted successfully.

Authenticated live Gemini end-to-end verification passed with a synthetic development user. The RAG request returned HTTP 200, one searchMetroKnowledge tool call and two source references. Route planning returned HTTP 200 with findMetroRoute. Travel-buddy lookup returned HTTP 200 with findTravelBuddies. Five synthetic conversations and ten messages were created and then cleaned up.

## H. RAG Knowledge Assistant end-to-end results

Live RAG passed using real Gemini embeddings, Atlas vector retrieval and Gemini generation. The answer included two DMRC source references. Insufficient-information handling returned a safe limitation response for live crowd status, and the prompt-injection request returned a safe response without treating retrieved text as instructions.

## I. Existing Metro tool integration results

Existing route and matching services remain authoritative. Full regression coverage passed for route calculation, station aliases, route boundaries, matching direction, shared stations, departure windows, private-data isolation and empty match behavior. AI tools remain read-only and do not expose arbitrary database or filesystem access.

## J. Full backend test-suite results

~~~powershell
$env:MONGOMS_SYSTEM_BINARY="C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe"
npm test
~~~

Result: 138 tests passed, 0 failed, 0 skipped. The installed local MongoDB 8.2.3 system binary was used for the disposable MongoMemoryServer suite; no 881 MB download was required.

## K. AI-focused test results

AI foundation/status tests: 8 passed, 0 failed. Coverage includes disabled mode, mock generation, embeddings, intent inference, chunking, source allowlisting, status endpoint and unauthenticated chat rejection.

Repeatable development verification:

~~~powershell
cd "C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam\Backend"
npm run verify:ai:dev
~~~

Result: database ping, production denial, model initialization, conversation persistence, ownership isolation, deletion, knowledge persistence and retrieval all passed.

## L. Frontend lint and build results

- npm run lint: passed.
- npm run build: passed.
- 135 modules transformed.
- Existing large JavaScript chunk warning remains.

## M. Desktop and mobile browser test results

BLOCKED by the computer-use browser isolation: local Vite was running on port 5174, but the in-app browser returned ERR_CONNECTION_REFUSED. API-level authenticated live testing passed; no browser assertion is being fabricated.

## N. Live AI evaluation results

NOT RUN. The live smoke and focused scenario requests passed, but the full 60-query evaluation was not executed because a persistent usage-limit authorization was not available in the repository configuration. No mock result is represented as live quality.

## O. Performance measurements

No live provider or Atlas latency measurements were taken. The database ping and synthetic persistence operations completed successfully, but these are not production latency benchmarks.

## P. Security and dependency audit results

- Backend audit: 0 vulnerabilities.
- Frontend audit: 0 vulnerabilities.
- Production database access check: denied.
- No credentials or complete connection strings were printed.
- No production writes or destructive operations were performed.
- No vector index was created.
- No paid service was enabled.

The current official Google documentation states that gemini-embedding-001 remains available for text-only embeddings, while the current [model documentation](https://aistudio.google.com/docs/models) and [deprecation documentation](https://aistudio.google.com/docs/deprecations) document a changing model lifecycle. The [embedding documentation](https://aistudio.google.com/docs/embeddings) identifies gemini-embedding-001 as the text-only option retained alongside newer embedding models. Live account access, quota and the selected generation model therefore still require verification after local configuration.

## Q. Defects discovered and fixed

1. MongoDB service hardcoded the old metrosangam database and ignored configured MONGODB_URI; fixed with URI priority and database-name derivation.
2. Embedding provider compatibility regression after independent provider configuration; fixed to support both embeddingProvider and legacy provider configuration.
3. Live Gemini embeddings were not unit-normalized; fixed provider output normalization and verified norm 1.000000.
4. Code fallback generation model was outdated; changed from gemini-2.5-flash to gemini-3.5-flash-lite.
5. Ingestion CLI source metadata incorrectly named the registry instead of DMRC; corrected to Delhi Metro Rail Corporation.
3. Added explicit vector index configuration and embedding-provider environment settings.
4. Added repeatable development verification script.

## R. Changed files

- Backend/src/config/database/db.js
- Backend/.env.example
- Backend/package.json
- Backend/package-lock.json
- Backend/src/ai/config.js
- Backend/scripts/ingestMetroKnowledge.mjs
- Backend/dmrc-faq-tickets-fare.md
- Backend/dmrc-travel-advisory.md
- Backend/src/ai/providers/embeddingProvider.js
- Backend/src/ai/config.js
- Backend/src/ai/knowledge/vectorSearch.js
- Backend/src/ai/tools/toolRegistry.js
- Backend/scripts/verifyAiMongoDevelopment.mjs
- docs/METROSANGAM_GENERATIVE_AI_FINAL_VALIDATION_REPORT.md

## S. Remaining blockers

- Complete the authorized 60-query evaluation.
- Run browser E2E in an environment where the local frontend is reachable by the browser harness.
- Migrate the provider adapter from legacy generateContent to the current Interactions API before production use.

## T. Exact local execution instructions

Backend development database verification:

~~~powershell
cd "C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam\Backend"
npm run verify:ai:dev
~~~

Full backend tests:

~~~powershell
$env:MONGOMS_SYSTEM_BINARY="C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe"
npm test
~~~

Backend startup:

~~~powershell
npm run start
~~~

Frontend:

~~~powershell
cd "C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam\Frontend\MetroSangam"
npm run dev
~~~

Knowledge ingestion:

~~~powershell
cd "C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam\Backend"
npm run ingest:knowledge -- .\approved.md dmrc-passenger-information "DMRC passenger information" https://delhimetrorail.com/
~~~

## U. Final feature acceptance matrix

| Feature | Development DB | Mock integration | Live provider | Atlas index | Browser | Overall |
|---|---|---|---|---|---|---|
| AI Copilot conversations | PASSED | PASSED | PASSED | Not required | Browser blocked | Conditional |
| Route/station/buddy tools | PASSED by full regression and live smoke | PASSED | PASSED | Not required | Browser blocked | Conditional |
| Knowledge persistence | PASSED | PASSED | PASSED | READY | Browser blocked | Conditional |
| RAG retrieval | Local cosine PASSED | PASSED | PASSED | READY/queryable | Browser blocked | Conditional |
| Existing application | Full suite 138/138 passed | N/A | N/A | N/A | Not run | PASSED |
