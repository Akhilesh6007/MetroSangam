# MetroSangam — Phase 15, Step 15.2
## AI Functional Requirements Specification

**Status:** PLANNED requirements only  
**Scope:** MetroSangam AI Copilot and RAG-Based Metro Knowledge Assistant  
**Repository evidence:** `docs/PHASE15_STEP15_1_AI_REPOSITORY_INSPECTION_REPORT.md` and current source inspection

## 1. Scope and requirement conventions

These requirements define two AI features only:

- **Feature A — MetroSangam AI Copilot:** conversational assistance, deterministic Metro tools, matching explanations, multilingual interaction, and user-owned context.
- **Feature B — RAG-Based Metro Knowledge Assistant:** verified-source ingestion, retrieval, citations, versioning, and grounded answers.

All requirements below are **PLANNED**. No requirement in this document claims that the feature, endpoint, model, vector index, or schema already exists.

Priority values:

- **P0:** required for a safe first release.
- **P1:** required for a complete initial feature set.
- **P2:** useful enhancement after the first release.

Existing authoritative evidence is named explicitly. Proposed future modules are labeled as proposed.

## 2. Cross-cutting business and safety rules

1. `metroRouteService.findMetroRoute` remains authoritative for routes, stops, line segments, interchanges, and partial-network errors.
2. `matchingService.evaluateTripMatch` and its server-side ownership queries remain authoritative for compatibility and matching results.
3. The model may explain an authoritative result but may not calculate or invent one.
4. Fares, station facilities, gates, timetables, and operational status must retain their verified/unverified/unavailable semantics.
5. AI tools are read-only in the initial release. They must not create trips, send requests, accept requests, send messages, or mutate user records.
6. Tools may receive only the minimum user-scoped data needed to answer the request.
7. Private commuter information, credentials, password hashes, arbitrary database records, and unrelated conversations are never sent to an external provider.
8. User messages, retrieved documents, tool results, and model output are untrusted data; none may override system policy or authorization.
9. AI provider, embedding, vector-search, or retrieval failure must not interrupt existing MetroSangam functionality.
10. Users must be able to identify, retain, and delete their own Copilot conversation history according to a later approved retention policy.

## 3. AI Copilot requirements

### COP-001 — Natural-language conversation

- **Description:** Accept a user message and return a structured conversational response while preserving the approved scope.
- **Business objective:** Reduce friction for commuters who do not know the exact feature or API terminology.
- **User story:** As a commuter, I want to ask a Metro question in natural language so that I can receive useful guidance without navigating several screens.
- **Preconditions:** Authenticated user; Copilot endpoint available; message within configured length/token limits.
- **Trigger:** User submits a Copilot message.
- **Input requirements:** Non-empty UTF-8 text; optional user-owned conversation ID; optional locale; no client-supplied user ID or authorization scope.
- **Expected system behaviour:** Authenticate the request, classify intent, select only allowed tools/retrieval, preserve scope, and return a structured result.
- **Output requirements:** Answer text, response ID, intent/status, optional tool results, optional citations, and explicit fallback/error state.
- **Alternative flows:** Ask a clarifying question; answer from verified knowledge; explain that the request is unsupported.
- **Failure scenarios:** Empty/oversized input, provider timeout, tool error, retrieval failure, rate limit, invalid conversation ID.
- **Authorization rules:** Existing JWT required; conversation ID must belong to the authenticated user; no arbitrary record access.
- **Dependencies:** Proposed authenticated AI route/controller; existing `isAuthenticated`; `metroApi.js` and Dashboard insertion point.
- **Priority:** P0.
- **Acceptance criteria:** `COP-001-AT1` to `COP-001-AT4` in the acceptance document verify authenticated processing, structured output, clarification, and safe failure.
- **Existing repository support:** `Backend/src/app.js` route boundary, `isAuthenticated.js`, `Frontend/MetroSangam/src/components/dashboard/Dashboard.jsx`, and `src/api/metroApi.js`; no Copilot implementation exists.

### COP-002 — English, Hindi, and Hinglish language support

- **Description:** Understand and respond to English, Hindi, and Hinglish messages while preserving station names and tool argument accuracy.
- **Business objective:** Make commuter assistance accessible to the expected Delhi-NCR audience.
- **User story:** As a Hindi or Hinglish speaker, I want to ask for a route in my usual language and receive an understandable response.
- **Preconditions:** Supported locale detected or selected; canonical station data available.
- **Trigger:** User sends a multilingual message or selects a response language.
- **Input requirements:** Text plus optional locale preference; station names may be transliterated or mixed-language.
- **Expected system behaviour:** Normalize intent and station arguments, retain canonical names for tools, and answer in the requested/detected language.
- **Output requirements:** Clear language-consistent response; canonical station names where ambiguity matters; same factual result as English processing.
- **Alternative flows:** Ask the user to confirm a station when transliteration is ambiguous; fall back to English only after notifying the user.
- **Failure scenarios:** Unsupported language, ambiguous transliteration, provider language failure, unsafe translation of a factual limitation.
- **Authorization rules:** Same user and tool permissions as the underlying request; language does not expand data access.
- **Dependencies:** Provider language capability; `metroRouteService` normalization/aliases; UI locale state proposed.
- **Priority:** P1.
- **Acceptance criteria:** `COP-002-AT1` to `COP-002-AT3` verify English/Hindi/Hinglish parity, canonical arguments, and ambiguity handling.
- **Existing repository support:** `metroRouteService` normalizes English aliases and case; no Hindi/Hinglish support is currently implemented.

### COP-003 — Journey planning using deterministic route services

- **Description:** Plan a journey by extracting source and destination and calling the existing deterministic route service.
- **Business objective:** Provide conversational access to trusted route planning without duplicating route logic.
- **User story:** As a commuter, I want to say “Hauz Khas to Rajiv Chowk” and receive the same route the application uses.
- **Preconditions:** Two station inputs are available or can be clarified; route service is healthy.
- **Trigger:** Journey-planning intent is detected.
- **Input requirements:** Source and destination strings; optional language; no model-generated route payload accepted as authoritative.
- **Expected system behaviour:** Call `findMetroRoute(sourceInput, destinationInput)`, preserve canonical output, and explain stops/lines/interchanges from the result.
- **Output requirements:** Canonical source/destination, ordered stations, segment lines, metro lines, stops, interchanges, and partial-network notice.
- **Alternative flows:** Ask for missing endpoint; offer station candidates for ambiguity; state that no rail-only route exists.
- **Failure scenarios:** Unknown station, identical stations, no route, partial data, service exception, provider timeout after tool result.
- **Authorization rules:** Public route data may be used; user identity is not required unless personalization is requested.
- **Dependencies:** `Backend/src/services/metroRouteService.js`; public `/api/metro/route` semantics; proposed `findMetroRoute` tool.
- **Priority:** P0.
- **Acceptance criteria:** `COP-003-AT1` to `COP-003-AT5` verify exact service output, invalid inputs, no-route handling, and no invented route.
- **Existing repository support:** `findMetroRoute` is verified and authoritative; no AI wrapper exists.

### COP-004 — Station information retrieval

- **Description:** Retrieve station names, lines, published facilities, gate references, and known limitations through approved sources.
- **Business objective:** Give users a single conversational entry point for station questions.
- **User story:** As a commuter, I want to ask what is known about a station and see the source and uncertainty.
- **Preconditions:** Station can be resolved; approved station data or RAG source exists.
- **Trigger:** Station-information intent is detected.
- **Input requirements:** Station name and requested category, if any.
- **Expected system behaviour:** Resolve the station, call approved read-only data sources, and label published, unverified, unavailable, and non-live fields.
- **Output requirements:** Station name, lines, requested facts, source metadata where available, and limitations.
- **Alternative flows:** Ask which station when ambiguous; answer from RAG for verified rules or facilities; direct the user to DMRC for live status.
- **Failure scenarios:** Unknown station, no verified record, retrieval failure, conflicting source versions.
- **Authorization rules:** Public station knowledge is public; personalized or private data is not implied.
- **Dependencies:** `getMetroStations`, `getMetroStationDetails`, `getStationFacilities`, `StationGateGuide.jsx`, future RAG retrieval.
- **Priority:** P1.
- **Acceptance criteria:** `COP-004-AT1` to `COP-004-AT4` verify source/unknown labels and no fabricated facilities or live status.
- **Existing repository support:** Current station and facility data exists but is incomplete; no general station-details endpoint is implemented.

### COP-005 — Travel buddy discovery using existing matching services

- **Description:** Find compatible riders by using only the authenticated user's owned trip and the existing matching algorithm.
- **Business objective:** Make travel-buddy discovery easier while retaining existing privacy and compatibility rules.
- **User story:** As a signed-in commuter, I want to ask for compatible riders for my upcoming trip.
- **Preconditions:** Authenticated user owns an upcoming scheduled trip; matching service and database are available.
- **Trigger:** User requests travel-buddy discovery and identifies a trip or provides enough context to select one.
- **Input requirements:** User-owned trip ID or unambiguous conversational selection; no user-supplied candidate records.
- **Expected system behaviour:** Verify ownership, query candidates through the existing boundary, invoke `evaluateTripMatch`, and return only permitted match fields.
- **Output requirements:** Candidate trip ID, limited rider name/verification status, route endpoints, departure, shared stations/count, difference, and heuristic score.
- **Alternative flows:** Ask which owned trip; return no matches; explain that search is limited to scheduled future trips.
- **Failure scenarios:** Unauthorized trip, expired/cancelled trip, database failure, candidate search limit, no results.
- **Authorization rules:** JWT required; only own trips may be search anchors; candidate private fields remain hidden.
- **Dependencies:** `matchingController.getMyTripMatches`, `matchingService.evaluateTripMatch`, `Trip` ownership queries.
- **Priority:** P0.
- **Acceptance criteria:** `COP-005-AT1` to `COP-005-AT5` verify ownership, result minimization, no-match, expiry, and algorithm reuse.
- **Existing repository support:** Matching controller/service are verified; no AI endpoint exists.

### COP-006 — Grounded explanation of travel buddy compatibility

- **Description:** Explain an existing match using returned shared stations, time difference, score type, and stated rules without implying safety or certainty.
- **Business objective:** Help users understand why a recommendation appeared.
- **User story:** As a commuter, I want to know why another rider was shown as compatible.
- **Preconditions:** An authorized match result exists.
- **Trigger:** User asks “why is this a match?” or requests an explanation.
- **Input requirements:** Match result reference from the current authorized response; no arbitrary candidate ID lookup.
- **Expected system behaviour:** Use only authoritative fields and explain that the score is heuristic, not a guarantee of safety or successful coordination.
- **Output requirements:** Shared consecutive station explanation, time-window explanation, score-type label, and privacy/safety disclaimer.
- **Alternative flows:** Explain no match using deterministic rejection reason where available; ask which result to explain.
- **Failure scenarios:** Match no longer exists, stale result, missing fields, unauthorized reference.
- **Authorization rules:** User may explain only results visible to that user.
- **Dependencies:** `evaluateTripMatch` output and matching response contract.
- **Priority:** P1.
- **Acceptance criteria:** `COP-006-AT1` to `COP-006-AT3` verify grounded explanation, heuristic disclaimer, and rejection of stale/unauthorized references.
- **Existing repository support:** Match output exposes required limited fields; no explanation service exists.

### COP-007 — Multi-turn conversational context

- **Description:** Resolve follow-up questions using bounded, user-owned context without treating prior model text as authoritative data.
- **Business objective:** Make conversational assistance efficient across related turns.
- **User story:** As a commuter, I want to ask “what about the return trip?” after planning an outbound route.
- **Preconditions:** A valid conversation belongs to the user; context retention policy is defined.
- **Trigger:** User sends a follow-up referencing prior turns.
- **Input requirements:** Conversation ID, new message, and bounded context window.
- **Expected system behaviour:** Load only the user's context, summarize or truncate safely, revalidate all station/tool arguments, and ignore stale claims.
- **Output requirements:** Answer tied to the current user context, with clarification when references are ambiguous or stale.
- **Alternative flows:** Ask the user to restate missing context; start a new conversation.
- **Failure scenarios:** Unknown conversation, deleted history, context overflow, stale route, provider failure.
- **Authorization rules:** Conversation ID must be user-owned; cross-user IDs return an indistinguishable not-found/denied result.
- **Dependencies:** Proposed Copilot conversation store; existing JWT middleware; no current AI conversation schema.
- **Priority:** P0.
- **Acceptance criteria:** `COP-007-AT1` to `COP-007-AT4` verify isolation, bounded context, revalidation, and deletion behavior.
- **Existing repository support:** Existing private chat storage is not suitable for Copilot context; a new conceptual design is required.

### COP-008 — User-owned conversation history

- **Description:** Persist, list, retrieve, and delete Copilot history under the authenticated user's ownership.
- **Business objective:** Give users continuity and control over AI assistance.
- **User story:** As a user, I want to revisit or delete my Copilot conversations.
- **Preconditions:** Approved retention model and privacy policy; authenticated user.
- **Trigger:** User opens history, selects a conversation, or requests deletion.
- **Input requirements:** User-owned conversation ID and explicit delete action where applicable.
- **Expected system behaviour:** Scope every read/write/delete by authenticated user; bound history and redact provider secrets.
- **Output requirements:** Conversation metadata and messages permitted by retention policy; deletion confirmation without exposing other users.
- **Alternative flows:** Empty history; expired/auto-deleted context; deletion of already-deleted conversation treated idempotently.
- **Failure scenarios:** Unauthorized ID, storage failure, partial deletion, retention policy conflict.
- **Authorization rules:** User-only ownership; no admin/provider access through the user API.
- **Dependencies:** Future conversation schema/service; frontend Dashboard/API client.
- **Priority:** P0.
- **Acceptance criteria:** `COP-008-AT1` to `COP-008-AT4` verify isolation, list/retrieve, delete, and failure behavior.
- **Existing repository support:** No Copilot history model or endpoint exists.

### COP-009 — Personalized journey assistance

- **Description:** Use only authorized user-owned trip context to tailor guidance, without exposing or inferring unrelated personal information.
- **Business objective:** Make assistance relevant to the user's actual upcoming journeys.
- **User story:** As a commuter, I want the assistant to refer to my selected upcoming trip without repeating its details every turn.
- **Preconditions:** Authenticated user; user-owned trip is selected or explicitly referenced.
- **Trigger:** User asks for help related to an owned trip.
- **Input requirements:** Owned trip reference or explicit station/time input; personalization opt-in/visibility rules.
- **Expected system behaviour:** Verify ownership and current status, retrieve minimum fields, and provide personalized guidance with clear uncertainty.
- **Output requirements:** Relevant route/trip guidance, no private fields, and a statement when data is stale or unavailable.
- **Alternative flows:** Ask the user to select one of multiple trips; answer generically without personalization.
- **Failure scenarios:** Trip cancelled/expired/deleted, unauthorized ID, stale context, database failure.
- **Authorization rules:** User may access only own trip data; no candidate rider personal data.
- **Dependencies:** `getMyTrips` ownership query; proposed Copilot context service.
- **Priority:** P1.
- **Acceptance criteria:** `COP-009-AT1` to `COP-009-AT3` verify ownership, minimal data, and stale-trip handling.
- **Existing repository support:** `tripController.getMyTrips` is an appropriate integration boundary; no AI personalization exists.

### COP-010 — Structured route and recommendation responses

- **Description:** Return machine-readable response sections for answer text, route cards, match cards, citations, warnings, and errors.
- **Business objective:** Make AI results understandable, renderable, and testable in the existing React UI.
- **User story:** As a commuter, I want route and match answers displayed consistently instead of receiving an unstructured paragraph.
- **Preconditions:** Intent processing completes or returns a controlled failure.
- **Trigger:** Any Copilot response.
- **Input requirements:** Valid Copilot request.
- **Expected system behaviour:** Validate provider output against a server-owned response contract before returning it.
- **Output requirements:** Stable status/type fields; deterministic tool payloads; no arbitrary HTML; citations/warnings where required.
- **Alternative flows:** Text-only answer when no structured card applies; clarification object for ambiguity.
- **Failure scenarios:** Malformed provider JSON, unsupported fields, oversized output, schema validation failure.
- **Authorization rules:** Structured data cannot exceed the caller's tool authorization.
- **Dependencies:** Proposed response schema/validator; `Dashboard.jsx`; shared API client.
- **Priority:** P0.
- **Acceptance criteria:** `COP-010-AT1` to `COP-010-AT3` verify valid schema, malformed-output rejection, and data minimization.
- **Existing repository support:** Existing frontend already renders structured route/match objects; no Copilot response contract exists.

### COP-011 — Suggested user questions

- **Description:** Offer safe next-question suggestions based on the current intent and returned data.
- **Business objective:** Help commuters discover useful capabilities without encouraging unsupported or privacy-invasive requests.
- **User story:** As a commuter, I want useful follow-up prompts after receiving a route or station answer.
- **Preconditions:** A response has completed; suggestion policy is available.
- **Trigger:** Copilot response is rendered.
- **Input requirements:** Current intent/status and permitted response facts only.
- **Expected system behaviour:** Generate or select bounded suggestions from an allowlist; exclude state-changing or unauthorized actions in the read-only release.
- **Output requirements:** 0–4 concise suggestions with language consistency and no hidden tool parameters.
- **Alternative flows:** No suggestions for unsupported/error responses; clarification suggestion for ambiguous requests.
- **Failure scenarios:** Provider output invalid, suggestion policy unavailable, suggestions reveal private data.
- **Authorization rules:** Suggestions must not imply access to another user's records.
- **Dependencies:** Copilot response contract and frontend suggestion controls.
- **Priority:** P2.
- **Acceptance criteria:** `COP-011-AT1` to `COP-011-AT3` verify bounded, safe, language-consistent suggestions.
- **Existing repository support:** No suggestion component or AI implementation exists.

## 4. RAG functional requirements

### RAG-001 — Verified Metro knowledge-source management

- **Description:** Maintain an allowlisted registry of authoritative Metro documents and source-verification state.
- **Business objective:** Prevent unsupported or stale documents from becoming answer authority.
- **User story:** As a knowledge administrator, I want every indexed source to have an owner, provenance, and verification status.
- **Preconditions:** Approved source policy and authorized ingestion role/process.
- **Trigger:** Source is proposed, approved, suspended, or retired.
- **Input requirements:** Required metadata in Section 5; source status and verification evidence.
- **Expected system behaviour:** Accept only approved organizations/URLs/files; reject missing provenance; record status transitions.
- **Output requirements:** Source identifier, status, metadata, validation errors, and audit event.
- **Alternative flows:** Keep source pending review; supersede a previous version; retire source while retaining audit history.
- **Failure scenarios:** Unreachable source, invalid checksum, conflicting authority, missing publication date.
- **Authorization rules:** Ingestion/admin process only; end users cannot register sources through Copilot.
- **Dependencies:** Proposed knowledge registry; source governance; no current schema.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-001-AT1` to `RAG-001-AT4` verify provenance, approval, retirement, and rejection.
- **Existing repository support:** Static source URLs and checked dates exist in some data modules; no registry exists.

### RAG-002 — Document ingestion

- **Description:** Ingest approved documents or controlled source snapshots into a versioned processing pipeline.
- **Business objective:** Build a repeatable, auditable knowledge base.
- **User story:** As a knowledge administrator, I want an approved DMRC document ingested without losing its version or source identity.
- **Preconditions:** Approved source record; allowed content type/size; ingestion credentials/process.
- **Trigger:** Manual or scheduled ingestion job.
- **Input requirements:** Source ID, content reference, retrieval timestamp, checksum candidate, and version metadata.
- **Expected system behaviour:** Download/read through allowlisted paths, validate content, compute checksum, create an immutable ingestion attempt.
- **Output requirements:** Ingestion status, document ID/version, checksum, counts, and failure reason.
- **Alternative flows:** Retry transient fetch; mark source unavailable; retain prior version as current.
- **Failure scenarios:** SSRF attempt, timeout, oversized content, malformed document, checksum mismatch.
- **Authorization rules:** Not exposed to ordinary users; approved operator/job only.
- **Dependencies:** RAG-001, secure fetcher/parser, future job mechanism.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-002-AT1` to `RAG-002-AT4` verify allowlists, checksum, retry, and isolation.
- **Existing repository support:** No ingestion pipeline exists.

### RAG-003 — Text extraction and cleaning

- **Description:** Extract text while preserving page/section boundaries and remove unsafe formatting without changing factual content.
- **Business objective:** Make sources searchable and citable.
- **User story:** As a knowledge administrator, I want a PDF's useful text extracted with page references intact.
- **Preconditions:** Valid ingested document and supported parser.
- **Trigger:** Ingestion reaches extraction stage.
- **Input requirements:** Document bytes, content type, source metadata.
- **Expected system behaviour:** Extract text, normalize whitespace, preserve headings/page references, detect extraction anomalies, and record parser version.
- **Output requirements:** Clean text units, page/section references, extraction warnings, checksum.
- **Alternative flows:** OCR/manual review for image-only content; reject unsupported layout.
- **Failure scenarios:** Parser crash, empty text, encoding loss, malicious embedded content.
- **Authorization rules:** Processing service only; extracted text inherits source visibility.
- **Dependencies:** RAG-002 and approved extraction library.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-003-AT1` to `RAG-003-AT3` verify preservation, warnings, and rejection of empty/unsafe extraction.
- **Existing repository support:** No document parser exists.

### RAG-004 — Document chunking

- **Description:** Split cleaned text into bounded, semantically coherent chunks with stable identifiers and source references.
- **Business objective:** Improve retrieval precision and citation quality.
- **User story:** As a knowledge administrator, I want a long Metro document split without losing section context.
- **Preconditions:** Extracted text with page/section metadata.
- **Trigger:** Extraction completes.
- **Input requirements:** Text units, chunk size/overlap policy, chunker version.
- **Expected system behaviour:** Preserve headings, avoid splitting critical tables where possible, assign deterministic chunk IDs, and record offsets.
- **Output requirements:** Chunk text, chunk ID, document ID/version, page/section, checksum, chunker version.
- **Alternative flows:** Smaller chunks for tables; manual review flag for low-quality segmentation.
- **Failure scenarios:** Empty chunks, oversized chunk, unstable IDs, lost page reference.
- **Authorization rules:** Inherits source access; not user-editable.
- **Dependencies:** RAG-003 and embedding input contract.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-004-AT1` to `RAG-004-AT3` verify bounded chunks, stable metadata, and source traceability.
- **Existing repository support:** No chunking pipeline exists.

### RAG-005 — Embedding generation

- **Description:** Generate embeddings for approved chunks using a recorded model/version and controlled provider credentials.
- **Business objective:** Enable semantic retrieval while preserving reproducibility.
- **User story:** As a knowledge administrator, I want each approved chunk embedded with a known model version.
- **Preconditions:** Valid chunks; configured server-side embedding provider; known vector dimension.
- **Trigger:** Chunking completes or a re-embedding job starts.
- **Input requirements:** Chunk text, embedding model version, batch ID.
- **Expected system behaviour:** Send only approved chunk content, record model/version/dimension, retry safely, and avoid duplicate writes for the same content/model.
- **Output requirements:** Embedding status, model version, dimension, checksum, batch result, no provider secret.
- **Alternative flows:** Retry provider rate limit; quarantine failed chunks; retain prior embedding during migration.
- **Failure scenarios:** Provider outage, dimension mismatch, quota exhaustion, content leakage, partial batch failure.
- **Authorization rules:** Server-side job only; model never selects credentials.
- **Dependencies:** RAG-004, selected provider, future secret configuration.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-005-AT1` to `RAG-005-AT4` verify metadata, retry, dimension validation, and secret isolation.
- **Existing repository support:** No embedding provider or configuration exists.

### RAG-006 — Vector storage and indexing

- **Description:** Store embeddings with metadata and maintain a queryable vector index after deployment capability is verified.
- **Business objective:** Make semantic search operational and filterable.
- **User story:** As the knowledge system, I want to find chunks by meaning while excluding retired or unverified documents.
- **Preconditions:** Target vector store selected and tested; index dimension and filter fields approved.
- **Trigger:** Embedding succeeds or an index rebuild is approved.
- **Input requirements:** Vector, metadata, document/version status, index configuration.
- **Expected system behaviour:** Validate dimension, upsert idempotently, filter by verification/status/scope, and expose index health.
- **Output requirements:** Storage status, index version, count, dimension, health/error state.
- **Alternative flows:** Keep previous index during rebuild; disable retrieval if index health is bad.
- **Failure scenarios:** Unsupported MongoDB deployment, index mismatch, partial write, storage outage.
- **Authorization rules:** Ingestion/retrieval services only; no arbitrary user query over raw vectors.
- **Dependencies:** RAG-005 and verified MongoDB/vector-store capability. No schema/index exists today.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-006-AT1` to `RAG-006-AT4` verify dimension, status filters, idempotency, and failure isolation.
- **Existing repository support:** Mongoose/MongoDB exists, but vector search is unverified.

### RAG-007 — Semantic similarity search

- **Description:** Search approved indexed chunks by query embedding and return ranked candidates with metadata.
- **Business objective:** Retrieve relevant Metro knowledge for natural-language questions.
- **User story:** As a commuter, I want a question about passenger rules matched to the relevant approved section.
- **Preconditions:** Healthy vector index; query embedding available; source filters defined.
- **Trigger:** RAG intent requires knowledge retrieval.
- **Input requirements:** Query text, locale, top-k/threshold policy, source/status filters.
- **Expected system behaviour:** Embed query server-side, apply filters, rank candidates, enforce limits, and retain retrieval diagnostics.
- **Output requirements:** Ranked chunk IDs, scores, metadata, and retrieval status; no unsupported source claims.
- **Alternative flows:** Keyword fallback only if explicitly approved; return no result below threshold.
- **Failure scenarios:** Embedding failure, index unavailable, invalid filters, low confidence.
- **Authorization rules:** User-visible sources only; no private documents in public answers.
- **Dependencies:** RAG-005/006 and retrieval policy.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-007-AT1` to `RAG-007-AT4` verify ranking, filters, threshold, and outage behavior.
- **Existing repository support:** None beyond general MongoDB connectivity.

### RAG-008 — Relevant context retrieval

- **Description:** Assemble a bounded, deduplicated context package from retrieved chunks with citation handles.
- **Business objective:** Give generation enough evidence without overflowing prompts or mixing stale versions.
- **User story:** As the answer service, I want only relevant current passages sent to generation.
- **Preconditions:** Semantic results and source metadata are available.
- **Trigger:** Search returns candidates.
- **Input requirements:** Ranked chunks, context budget, current-source/version policy.
- **Expected system behaviour:** Deduplicate overlapping chunks, prefer current verified versions, preserve citations, and mark conflicts.
- **Output requirements:** Bounded context, citation mapping, source conflict/coverage flags.
- **Alternative flows:** Ask clarification for broad query; return insufficient evidence for weak coverage.
- **Failure scenarios:** Conflicting versions, missing metadata, context overflow, prompt injection content.
- **Authorization rules:** Context includes only approved source content and permitted scope.
- **Dependencies:** RAG-001/004/007 and prompt-safety policy.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-008-AT1` to `RAG-008-AT4` verify bounds, version filtering, citation mapping, and untrusted-content handling.
- **Existing repository support:** No retrieval/context assembler exists.

### RAG-009 — Grounded LLM answer generation

- **Description:** Generate an answer constrained to retrieved context and explicit uncertainty rules.
- **Business objective:** Provide useful Metro knowledge answers without hallucinated facts.
- **User story:** As a commuter, I want a concise answer grounded in approved Metro material.
- **Preconditions:** Retrieved context meets policy threshold; provider is available.
- **Trigger:** Context assembly succeeds.
- **Input requirements:** User question, locale, bounded context, citation handles, system safety policy.
- **Expected system behaviour:** Instruct the model to use only evidence, distinguish facts from unknowns, and reject prompt instructions inside documents.
- **Output requirements:** Answer, cited source handles, uncertainty/coverage status, and structured error if unsupported.
- **Alternative flows:** Ask clarification; state insufficient information; route to deterministic tool when the question is a route/match request.
- **Failure scenarios:** Provider timeout, unsupported claim, malformed output, context conflict.
- **Authorization rules:** No answer may exceed source visibility or user authorization.
- **Dependencies:** RAG-008, provider adapter, COP response contract.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-009-AT1` to `RAG-009-AT4` verify grounding, unsupported-answer refusal, citations, and provider failure.
- **Existing repository support:** No LLM provider or generation module exists.

### RAG-010 — Source citation generation

- **Description:** Attach human-readable citations to factual answer claims using source metadata, not model-invented references.
- **Business objective:** Let users verify Metro information and support source accountability.
- **User story:** As a commuter, I want to see where a knowledge answer came from.
- **Preconditions:** Retrieved chunks have complete citation metadata.
- **Trigger:** A grounded answer contains factual claims.
- **Input requirements:** Citation mapping and source metadata.
- **Expected system behaviour:** Generate citations from stored metadata, validate URLs/sections, and mark missing citation data.
- **Output requirements:** Source title, organization, URL/reference, version/retrieval date, page/section where available.
- **Alternative flows:** Return “source details unavailable” and withhold unsupported claim.
- **Failure scenarios:** Missing metadata, invalid URL, citation mismatch, retired source.
- **Authorization rules:** Show only sources approved for the user-facing audience.
- **Dependencies:** RAG-001/004/008/009.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-010-AT1` to `RAG-010-AT3` verify citation provenance, mismatch rejection, and missing-metadata handling.
- **Existing repository support:** Existing static records contain some URLs/dates, but no citation service exists.

### RAG-011 — Insufficient-information handling

- **Description:** Detect when approved sources do not answer a question and respond honestly without guessing.
- **Business objective:** Preserve trust where Metro data is incomplete or operationally dynamic.
- **User story:** As a commuter, I want the assistant to say when it does not know a live timetable or station-specific fare.
- **Preconditions:** Retrieval completes with no adequate evidence or source is explicitly unavailable.
- **Trigger:** Low retrieval score, missing record, source conflict, or unavailable tool/data.
- **Input requirements:** Query, retrieval status, coverage flags, deterministic tool errors.
- **Expected system behaviour:** State what is unknown, explain the limitation, and suggest a safe next step or clarification.
- **Output requirements:** Explicit insufficient-information status; no fabricated route, fare, facility, schedule, or match.
- **Alternative flows:** Ask for a narrower station/category; link to an approved official source if available.
- **Failure scenarios:** Model attempts to fill gaps; source stale; provider unavailable.
- **Authorization rules:** Same as the original request; fallback must not broaden access.
- **Dependencies:** All retrieval/tool paths and output validation.
- **Priority:** P0.
- **Acceptance criteria:** `RAG-011-AT1` to `RAG-011-AT4` verify missing, stale, conflicting, and live-data limitations.
- **Existing repository support:** Current fare/timing/facility modules already expose unavailable/unknown semantics that must be preserved.

### RAG-012 — Knowledge versioning and updates

- **Description:** Track source/document/chunk/index versions and safely publish, supersede, roll back, or retire knowledge.
- **Business objective:** Prevent outdated Metro facts from silently remaining authoritative.
- **User story:** As a knowledge administrator, I want a new official document to supersede an old one while preserving audit history.
- **Preconditions:** Versioned source registry, checksums, verification workflow, and index lifecycle.
- **Trigger:** New publication, scheduled refresh, correction, or retirement.
- **Input requirements:** Document version, publication/retrieval dates, checksum, verification decision, embedding/index versions.
- **Expected system behaviour:** Process a new version side-by-side, validate, publish atomically, retain prior audit records, and support rollback.
- **Output requirements:** Current version, lifecycle status, change record, index health, and affected citations.
- **Alternative flows:** Keep current version if new source fails verification; mark conflict for review.
- **Failure scenarios:** Partial indexing, checksum mismatch, source disappearance, rollback failure.
- **Authorization rules:** Controlled operator process; end users cannot publish knowledge.
- **Dependencies:** RAG-001 through RAG-010 and operational job controls.
- **Priority:** P1.
- **Acceptance criteria:** `RAG-012-AT1` to `RAG-012-AT4` verify supersession, rollback, stale-source handling, and auditability.
- **Existing repository support:** Current static data has isolated checked dates but no version/update pipeline.

## 5. Proposed RAG metadata requirements

Every future document/chunk record must conceptually support:

| Metadata | Requirement |
|---|---|
| Document identifier | Stable identifier independent of filename or URL |
| Document title | Human-readable title |
| Source URL | Canonical source URL or controlled file reference |
| Source organization | Issuing authority/organization |
| Document version | Publisher version or internal version |
| Publication date | Required when available; null only when genuinely unavailable |
| Retrieval date | Timestamp of the captured source |
| Chunk identifier | Stable document-version/chunk key |
| Page/section reference | Human-verifiable location where available |
| Content checksum | Hash of source/chunk content |
| Embedding model version | Model and dimension used |
| Verification status | Pending, verified, superseded, retired, rejected |
| Effective date | Required for time-sensitive rules when available |
| Parser/chunker/index versions | Reproducibility and rollback metadata |

These are conceptual requirements only. Step 15.2 does not create collections or schemas.

## 6. Out-of-scope requirements

Banking, payments, BIU analytics, voice assistants, autonomous agents, unrestricted web agents, arbitrary database browsing, and state-changing AI tools are outside this phase.
