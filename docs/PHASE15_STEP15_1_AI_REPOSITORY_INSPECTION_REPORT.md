# MetroSangam — Phase 15, Step 15.1
## Repository Inspection and Generative AI Integration Readiness Report

**Inspection date:** 12 December 2026  
**Inspected repository:** `C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam`  
**Branch:** `feature/generative-ai`  
**Scope:** Inspection and documentation only. No AI application code, database schema, business logic, dependency, lockfile, deployment, or credential changes were made.

## A. Final verdict

**CONDITIONALLY PASSED.**

The repository is sufficiently understood for Step 15.2 architectural design. The current deterministic route, trip, matching, request, authentication, and chat services provide usable integration boundaries for an AI Copilot. The repository also has enough static Metro data to begin a separately governed knowledge-source process.

The result is conditional because the current repository has no AI or RAG implementation, no conversation or knowledge-document schema, no verified vector-search configuration, inconsistent frontend API configuration, stale README documentation, no committed Git baseline or CI workflow, and non-zero dependency audit findings. These are readiness risks to resolve or explicitly accept before production implementation.

The AI scope must remain limited to:

1. MetroSangam AI Copilot.
2. RAG-Based Metro Knowledge Assistant.

The existing deterministic services must remain authoritative for routes, fares, station records, matching, permissions, and private-user data.

## B. Repository and branch information

### Verified repository state

- The Desktop path is a Git work tree.
- Current branch: `feature/generative-ai`.
- The repository has **no commits**; `HEAD` is not available.
- `git status --short --branch` reports the repository content as untracked, including the existing `Backend`, `Frontend`, `docs`, README, and workflow placeholder files. Because there is no commit, Git cannot distinguish pre-existing files from files added during this task.
- The repository contains only `.github/workflows/.gitkeep`; no CI workflow is implemented.
- `.gitignore` ignores `node_modules`, environment files except `.env.example`, build output, coverage, logs, and editor files.
- Real `.env` files exist under `Backend` and `Frontend/MetroSangam`; their values were not printed. Configuration key names were inspected only.
- The historical audit at `docs/PHASE13_FULL_PROJECT_AUDIT.md` describes the same Desktop repository but is not treated as current truth where source or command results differ.

### Repository structure

```text
MetroSangam/
├── Backend/
│   ├── src/
│   │   ├── config/database/
│   │   ├── controllers/
│   │   ├── data/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── socket/
│   │   └── utils/
│   └── test/
├── Frontend/MetroSangam/
│   ├── public/data/
│   └── src/
│       ├── api/
│       ├── components/
│       └── features/
├── docs/
└── README.md
```

## C. Verified technology stack

### Installed versions

| Layer | Verified implementation |
|---|---|
| Runtime | Node.js 22.13.0; npm 11.0.0 |
| Frontend | React 19.3.1, React DOM 19.3.1, Vite 7.3.8, Tailwind CSS 4.3.5, React Router DOM 7.18.6, React Leaflet 5.0.0, Leaflet 1.9.4 |
| Frontend networking | Native `fetch` in `src/api/metroApi.js`; Socket.IO client 4.8.4; Axios is declared but not used by the shared API client |
| Backend | Node.js ESM, Express 5.3.0, Helmet 8.3.0, CORS 2.8.6, express-rate-limit 8.7.5, dotenv 18.0.10 |
| Authentication | bcryptjs 3.0.3 and jsonwebtoken 9.0.3 |
| Database | Mongoose 9.12.2 with MongoDB driver transitively; MongoDB Memory Server 11.4.0 for isolated tests |
| Realtime | Socket.IO 4.8.4 on the shared Node HTTP server |
| Test runner | Node built-in test runner (`node --test`) |
| Frontend quality | ESLint 10.15.0 with React Hooks and React Refresh plugins |

The root README is outdated: it still describes the backend, database, authentication, REST API, GraphQL, and matching as planned, while the current source implements most of the backend and authenticated dashboard. The README also documents `VITE_API_URL`, while the shared API client reads `VITE_API_BASE_URL`.

## D. Frontend architecture

### Application shell and navigation

- `Frontend/MetroSangam/src/main.jsx` mounts React under `StrictMode` and `BrowserRouter`.
- `Frontend/MetroSangam/src/App.jsx` owns the landing page, authentication modal state, in-memory session state, dashboard visibility, and dashboard page selection.
- There are no current `<Routes>` declarations or URL-addressable application pages. `BrowserRouter` is present, but dashboard navigation is local React state (`home`, `find`, `trips`, `requests`, `messages`, `profile`). Refreshing the page loses the application state and token.
- `Frontend/MetroSangam/src/components/dashboard/Dashboard.jsx` is the authenticated application shell. It loads `/auth/me` and `/trips` in parallel, displays the navigation, and mounts the feature pages.

### Authentication state

- `AuthModal.jsx` calls `authApi.login` or `authApi.register`, then calls `authApi.getMe` with the returned access token.
- `App.jsx` stores `{ user, token }` in React memory only. There is no local storage, refresh-token flow, server logout/revocation endpoint, or session restoration after reload.
- The frontend uses the backend-issued JWT as a Bearer token through the shared API client and Socket.IO handshake.
- Form labels, dialog semantics, required fields, autocomplete attributes, and loading/error/status states are implemented.

### API client and configuration

- `src/api/metroApi.js` centralizes `fetch`, JSON parsing, Bearer authorization, error conversion, and the health/auth/metro/trip/request/chat API groups.
- The client reads `VITE_API_BASE_URL`, defaulting to `http://127.0.0.1:8080/api`.
- `Frontend/MetroSangam/.env.example` declares `VITE_API_URL`, which is not read by the shared client.
- Several feature components bypass the shared client and hardcode `http://127.0.0.1:8080`, including `FindBuddy`, `RoutePreview`, `MetroNetworkMap`, `MetroFareGuide`, `MetroTrainTimings`, `StationFareLookup`, `StationFacilities`, and `SelectedJourneyOverlay`.
- `MessagesPage.jsx` hardcodes the Socket.IO origin as `http://127.0.0.1:8080`.
- This is a verified deployment/integration blocker for any non-local frontend environment and for AI endpoints unless the configuration is normalized in a later implementation step.

### Existing UI and state conventions

- Components use function components and React hooks with local state, effects, explicit loading/error/empty states, and `role="alert"`/`role="status"` feedback where appropriate.
- `FindBuddy.jsx` composes station autocomplete, trip creation, route preview, map, nearby-station selection, fare guide, fare lookup, timing information, trip selection, matching, and join-request actions.
- `RequestsPage.jsx` handles incoming/sent request lists, pagination, accept/decline/withdraw actions, confirmation prompts, and refresh feedback.
- `MessagesPage.jsx` handles accepted conversations, paginated history, message send, receipts, typing state, reconnect behavior, and Socket.IO events.
- The authenticated journey tools are stacked in one long page rather than split into route-addressable or progressive-disclosure sections.

### AI Copilot integration point

The cleanest frontend insertion point is a new dashboard page or panel mounted by `Dashboard.jsx`, using the existing `page` navigation and `token` prop. The new UI should use the shared `apiRequest`/API client rather than adding another hardcoded base URL. `App.jsx` already owns session lifecycle and is the correct parent for session-level Copilot availability/error handling.

The Copilot UI should expose structured answer states: answer text, tool-derived journey/match cards, source citations when knowledge retrieval is used, insufficient-information messages, provider-unavailable messages, loading, cancellation, and retry. It should not silently replace existing route or matching screens.

## E. Backend architecture

### Application and server initialization

- `Backend/src/app.js` creates the Express application.
- Middleware order is Helmet, CORS, JSON parsing with a 20 kB limit, health endpoint, route registration, unknown-API 404 handling, and centralized error handling.
- CORS allows local development origins and `FRONTEND_URL`; production allows only the configured frontend origin.
- `Backend/src/server.js` creates one Node HTTP server for Express and Socket.IO, registers Socket.IO authentication/chat handling, connects MongoDB before listening, and starts on `PORT` or 8080.
- `Backend/src/config/database/db.js` requires `MONGO_URI`, connects with database name `metrosangam`, and pings MongoDB after connecting.
- `/api/health` is a liveness response and always returns a successful JSON response without checking Mongoose connection readiness. There is no separate readiness endpoint.
- No graceful-shutdown handlers for SIGTERM/SIGINT were found. Server error handling sets `process.exitCode`, but does not close HTTP, Socket.IO, or Mongoose resources.

### Routes

| Route group | Endpoints | Auth boundary |
|---|---|---|
| `/api/health` | `GET /api/health` | Public liveness response |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me` | Register/login public but rate-limited; `/me` authenticated |
| `/api/metro` | `GET /stations`, `/network`, `/route`, `/fare-slabs`, `/journey-fare`, `/station-facilities` | Public; static/data-backed responses |
| `/api/trips` | `POST /`, `GET /`, `GET /:tripId/matches`, `PATCH /:tripId/cancel`, `DELETE /:tripId` | All authenticated; match endpoint additionally rate-limited |
| `/api/trip-requests` | `POST /`, `GET /incoming`, `GET /sent`, `PATCH /:id/accept`, `/decline`, `/withdraw` | All authenticated |
| `/api/chats` | `GET /`, `GET /:requestId/messages`, `POST /:requestId/messages`, `POST /:requestId/receipts` | All authenticated; messages and receipts rate-limited |

### Middleware, validation, authorization, and errors

- `isAuthenticated.js` verifies a Bearer JWT with issuer, audience, and HS256 algorithm restrictions, loads a selected user projection, and sets `req.user` and `req.userId`.
- `accessToken.js` rejects secrets shorter than 32 bytes and uses configurable expiry, defaulting to 15 minutes.
- Validation is manual and route-specific. There is no shared schema-validation package or request DTO layer.
- The error handler logs the error with `console.error`; production 5xx responses are generic, while non-production responses expose `err.message`.
- Rate limits exist for auth, matching, join-request creation, message sending, and receipt updates. No global API limiter was found.
- No structured logger, request correlation ID, tracing, or readiness metrics were found.

### Socket.IO

- `server.js` shares the HTTP server with Socket.IO.
- `authenticateSocketToken.js` verifies the same JWT and confirms that the user still exists.
- `chatSocket.js` uses private `chat:<requestId>` rooms, checks accepted TripRequest membership before joining or typing, derives the sender identity from the socket token, and throttles typing updates.
- Socket handlers support join/leave, typing start/stop, inactivity cleanup, disconnect cleanup, and room-targeted update events.

## F. Database architecture

### Connection and data access

- MongoDB is accessed through Mongoose models and direct model queries in controllers.
- The configured database name is `metrosangam`; the actual URI was not printed or used by this inspection.
- The backend `.env` contains two `MONGO_URI` assignments. The effective value is order-dependent and must be manually reviewed later; it was not changed.
- The test suite uses isolated MongoDB Memory Server flows and mocks. No production or configured remote database was connected by the inspection.

### Existing collections/models

| Model | Key fields and controls | Indexes/relationships |
|---|---|---|
| `User` | name, normalized unique email, `passwordHash` excluded by default, optional home station/travel time, verification status, timestamps | Unique email; referenced by trips, requests, messages |
| `Trip` | owner, canonical source/destination, server-derived route stations and metro lines, future departure, description, scheduled/cancelled/completed status | Owner/departure and status/departure indexes; references `User` |
| `TripRequest` | target trip, requester trip, requester, recipient, pending/accepted/declined/withdrawn status, timestamps | Unique target-trip/requester pair; incoming/outgoing query indexes |
| `Message` | accepted request reference, JWT-derived sender, trimmed content max 2000, delivered/read timestamps | Conversation/time index; references TripRequest and User |

There is no `Conversation`, `CopilotMessage`, `KnowledgeDocument`, `KnowledgeChunk`, embedding, vector-index, source-citation, or AI-run model. No database schema was created or modified in this step.

### Conversation-storage readiness

The existing chat model treats an accepted `TripRequest` as the conversation key and persists private messages under that key. That is suitable for commuter chat authorization but is not an AI conversation model. Copilot history would need a separate, user-scoped design with bounded turns, retention/deletion rules, provider metadata, tool-call audit fields, and redaction controls. It should not reuse private commuter-chat authorization or expose chat records to the LLM.

### Vector-search readiness

MongoDB/Mongoose is present, but the repository contains no MongoDB Atlas Search/vector index definition, `$vectorSearch` usage, embedding field, embedding provider, or vector-dimension configuration. MongoDB vector-search capability in the deployed environment is therefore **unverified**. A later implementation must confirm the target MongoDB deployment, index support, driver compatibility, filtering strategy, and operational cost before selecting MongoDB as the RAG store.

## G. Verified existing functionality

### Deterministic Metro routing

`Backend/src/services/metroRouteService.js` exports:

- `getMetroStations()` — returns sorted canonical station names.
- `getMetroStationDetails()` — returns station names and associated public line names.
- `findMetroRoute(sourceInput, destinationInput)` — accepts two strings, normalizes case/spacing/Unicode, resolves aliases, rejects unknown or identical stations, and returns a minimum-stop route with line-change preference.

The route result includes `sourceStation`, `destinationStation`, `routeStations`, `segmentLines`, `metroLines`, `stops`, `interchanges`, and `isPartialNetwork`. The service throws on invalid or unavailable routes. It is deterministic and must remain authoritative for Copilot route planning.

### Metro data

Current measured data:

- 274 canonical stations.
- 14 ordered route segments in `METRO_LINES`.
- `NETWORK_IS_PARTIAL = true`.
- 270 coordinate matches out of 274 stations.
- Missing coordinates: `Bhalaswa`, `Deepali Chowk`, `Haiderpur Village`, and `Uttari Pitampura-Prashant Vihar`.
- `VERIFIED_DMRC_FARES` contains 0 station-pair records.
- `metroFareData.js` contains six static distance slabs, explicitly not station-pair calculations.
- `metroStationFacilities.js` contains one published station record, for Millennium City Centre Gurugram; other stations return `unknown` and `isLiveStatus: false`.
- `StationGateGuide.jsx` contains five station-specific gate reference groups and explicitly says the list is not exhaustive or live.
- `MetroTrainTimings.jsx` calculates route context but states that verified directional departure times and live arrivals are not loaded.
- Route and station data are candidate/development data and are not a certified real-time DMRC feed.

### Trips and matching

- `tripController.createTrip` accepts source station, destination station, ISO timestamp with timezone, and optional description up to 500 characters. It recalculates the route server-side and derives owner identity from JWT middleware.
- `getMyTrips` returns only the authenticated user's trips, paginated with a fixed limit of 10.
- Cancel and delete operations require both the trip ID and authenticated owner.
- `matchingService.getSharedSegment` finds the longest consecutive same-direction station sequence.
- `evaluateTripMatch` requires scheduled trips, different owners/trips, valid timestamps within 60 minutes, and at least three shared consecutive stations. It returns a heuristic score weighted 70% route similarity and 30% time similarity, plus limited rider identity (`name` and verification status only).
- The matching controller limits candidate search to 200 and results to 20 and only allows the trip owner to search.
- Matching compares `routeStations`, not `segmentLines`; this is a verified future false-match risk when different services share station names.

### Join requests

- `sendTripRequest` validates both IDs, requires a future scheduled target trip and requester-owned supporting trip, rejects self-joins, re-evaluates compatibility server-side, and derives requester/recipient identities from trusted data.
- A unique `(trip, requester)` index prevents duplicate requests.
- Acceptance requires the authenticated target-trip owner, rechecks both future scheduled trips and compatibility, and uses a pending-only atomic transition.
- Decline is recipient-only; withdraw is requester-only; both transition only pending records.

### Private chat

- `findAuthorizedConversation` requires an accepted TripRequest and current-user membership as requester or recipient.
- Message content is trimmed and limited to 1–2000 characters; sender identity is server-derived.
- Message history is paginated and selected fields exclude private profile data.
- Receipt updates prevent senders and unrelated users from marking messages; read implies delivered.
- Socket rooms are private and reauthorize membership before room join and typing events.

## H. Exact AI Copilot integration points

### Recommended backend boundary

Introduce a dedicated AI module in a later step, preferably under `Backend/src/ai/copilot/` with a thin route/controller boundary under `Backend/src/routes/aiRoutes.js`. Keep provider calls behind an adapter such as `providerClient`, and keep deterministic tools in a separate allowlisted registry. Do not put provider calls inside existing metro, trip, matching, request, or chat controllers.

Proposed request boundary:

```text
POST /api/ai/copilot
Authorization: Bearer <access token>
body: { conversationId?, message, locale? }
```

The endpoint should be authenticated, rate-limited, bounded by request/token budgets, and isolated so provider failure returns an AI-specific error without affecting core APIs.

### Tool candidates and exact sources

| Copilot capability | Existing authoritative source | Inputs and boundary |
|---|---|---|
| Plan a journey | `metroRouteService.findMetroRoute` | Two station strings; canonical aliases and partial-network errors remain authoritative |
| List/resolve stations | `getMetroStations`, `getMetroStationDetails` | Public read-only dataset; disclose partial status |
| Explain line/interchange details | Route result `segmentLines`, `metroLines`, `interchanges`; frontend `InterchangeGuide` conventions | Derived from route result, never invented by the model |
| Show reference fare slabs | `METRO_FARE_DATA` and `/api/metro/fare-slabs` | Clearly distinguish distance slabs from station-specific fare |
| Look up verified pair fare | `/api/metro/journey-fare` logic and `VERIFIED_DMRC_FARES` | Return unavailable/unsupported when no verified record exists; never estimate |
| Explain station facilities | `getStationFacilities` and `/api/metro/station-facilities` | Preserve `published`/`unverified`, source URL, checked date, and non-live status |
| Search compatible riders | `matchingService.evaluateTripMatch` plus authenticated trip ownership query in `matchingController` | Requires the user's own trip ID; return only existing limited match fields |
| Read user's trips | `tripController.getMyTrips` query boundary | Filter by `req.userId`; do not expose arbitrary users' trips |
| Send or manage a request | Existing `tripRequestController` rules | Should require explicit user confirmation; never let a model choose requester/recipient IDs |
| Private chat | Existing chat controller/socket authorization | Do not give the LLM access to private messages unless a separately authorized product requirement is approved |

The preferred implementation is to extract reusable application services from controllers where needed, preserving current authorization checks. Calling controllers directly from an LLM tool would couple tool execution to HTTP response objects and make authorization easier to bypass.

### Copilot behavior requirements

- English and Hindi/Hinglish interpretation may be handled by the provider, but tool arguments must be canonicalized and validated by MetroSangam.
- The model may explain a route result; it may not generate a route independently.
- The model may summarize a match result; it may not invent commuter profiles or infer private attributes.
- Fares, facilities, train timing, and service availability must carry their current verified/unverified limitations.
- Tool failures, provider timeouts, moderation failures, and insufficient data must produce explicit user-facing states.
- Provider credentials remain server-side and must never be exposed to the browser.

## I. Exact RAG integration points

### Recommended module boundary

Add a later `Backend/src/ai/knowledge/` or `Backend/src/services/rag/` module with separate ingestion, retrieval, citation, and generation responsibilities. No such module exists today.

Recommended pipeline:

```text
verified source documents
  -> source registration and checksum
  -> text extraction and normalization
  -> deterministic chunking with overlap and section metadata
  -> embedding generation
  -> vector storage and metadata filters
  -> top-k semantic retrieval
  -> citation assembly
  -> grounded answer generation
```

### Required metadata

Each future document/chunk should retain source title, issuing authority, canonical URL or file reference, publication/effective date, checked date, document version/checksum, section/page, language, operator/line/station scope, and chunk ID. Answers should cite the source title and relevant URL/section rather than returning opaque vector identifiers.

### Current source candidates and limitations

- `delhiMetroRoutes.js` is an application dataset and explicitly says it is not certified real-time DMRC data.
- `metroFareData.js` has a source URL and effective date but is a reference slab table, not a complete fare engine.
- `metroStationFacilities.js` has one published record and explicit unknown semantics.
- Gate information is sparse and non-live.
- Timetable information is not present.
- GeoJSON coordinates are candidate data with four missing stations.
- The historical audit is useful context but must not be ingested as authoritative Metro knowledge without versioning and source review.

### Retrieval and answer controls

- Filter retrieval by document status, operator, effective date, language, and station/line scope where applicable.
- Treat retrieved content as untrusted data. A document must not be able to override system instructions, tool permissions, or privacy rules.
- Require citations for factual knowledge answers.
- Return an insufficient-information response when retrieval confidence or source coverage is inadequate.
- Preserve source disagreement rather than asking the model to silently choose a fact.
- Verify target MongoDB vector-search support before deciding whether to store embeddings in MongoDB. Current source code provides no evidence that it is available.

## J. Existing services suitable for LLM tool calling

The following are suitable candidates after wrapping them in authenticated, typed tool adapters:

1. `findMetroRoute(sourceInput, destinationInput)` from `Backend/src/services/metroRouteService.js`.
2. `getMetroStations()` and `getMetroStationDetails()` from the same service.
3. `evaluateTripMatch(myTrip, otherTrip)` from `Backend/src/services/matchingService.js`, only after the caller has loaded an owned trip and candidate results through the existing boundary.
4. The ownership-filtered trip query in `getMyTrips` from `tripController.js`.
5. The route-validation and future-time rules in `createTrip` from `tripController.js`, preferably extracted into a reusable service rather than invoked as an HTTP controller.
6. The verified fare/facility read logic in `metroRoutes.js` and its static data modules, with status/source limitations preserved.
7. The accepted-conversation authorization predicate in `chatController.js` only for a future explicitly approved chat-assistant use case.

Not suitable for direct model access:

- Raw Mongoose models without user-scoped filters.
- `User.passwordHash`, email, or unrestricted profile records.
- Controller functions as untyped function calls.
- Socket room operations without the existing JWT and accepted-request checks.
- Static route data presented as live operational truth.

## K. Metro data and knowledge-source limitations

### Verified limitations

- The network flag is permanently marked partial in the current data module.
- The route graph is an application-maintained candidate dataset, not a live DMRC feed.
- Coordinate coverage is incomplete for four catalog stations.
- Station-pair fares are intentionally unavailable because the verified pair list is empty.
- The available fare slabs do not support safe station-pair fare inference.
- First/last train times and live arrivals are not loaded.
- Gate references cover only five stations and are not exhaustive or live.
- Facilities are published for one station only; other values are unknown, not negative.
- Airport Express, Aqua Line, and Rapid Metro Gurgaon are explicitly excluded from the DMRC fare calculation path.

### Implications for AI

The Copilot must disclose these boundaries in answers and should prefer `unknown`, `unavailable`, or `unsupported` over a plausible-sounding completion. RAG ingestion should begin with a source-governance list, not by embedding every existing JavaScript file as if it were verified public knowledge.

## L. Security and privacy considerations

### Controls that can be reused

- Helmet and explicit CORS configuration.
- JWT signature, issuer, audience, algorithm, expiry, and minimum-secret-length checks.
- bcrypt password hashing with password hash excluded from normal user projections.
- Server-derived trip/request/message identities.
- Ownership and accepted-participant predicates.
- Request/message/receipt/match rate limits.
- 20 kB JSON body limit and route-specific input length checks.
- Generic production 5xx responses.

### AI-specific requirements

- Keep provider credentials and embedding credentials in server-only environment variables.
- Minimize prompt data: use station names, route results, bounded match summaries, and user-approved fields; do not send email, password hashes, private messages, or unrelated profile data.
- Use an explicit tool allowlist and validate every model-produced argument against existing services.
- Require confirmation for state-changing actions such as creating trips or sending requests.
- Add per-user and global AI rate limits, token budgets, timeouts, cancellation, and provider-failure isolation.
- Redact secrets, tokens, and sensitive headers from logs and traces.
- Treat user messages and retrieved documents as untrusted prompt content and defend against prompt injection and instruction smuggling.
- Enforce user ownership and tenant/source visibility in retrieval filters.
- Define conversation retention, deletion, export, and provider data-retention policy before storing AI history.
- Cite only retrieved, approved sources; do not allow the model to create citations.
- If future ingestion accepts URLs, protect the fetcher against SSRF and enforce content-type, size, redirect, and domain allowlists.

### Current security findings

- Backend `npm audit --json`: **6 vulnerabilities** — 3 critical, 2 high, and 1 moderate. Findings include MongoDB driver issues, `mongodb-memory-server`/core, Mongoose transitive exposure, `engine.io-client`, and `ws`.
- Frontend `npm audit --json`: **1 low vulnerability** in transitive `minimatch`.
- No automatic fixes or dependency changes were applied, per scope.
- No global API rate limit, refresh/revocation flow, structured audit logging, secret scanning, or CI security job was found.
- `Backend/.env` has duplicate `MONGO_URI` keys. Values were not exposed or modified.

## M. Baseline verification commands and actual results

All checks were run without installing dependencies or changing application source. The backend test suite used its own isolated MongoDB Memory Server paths; the configured `.env` database was not connected.

| Check | Command | Actual result |
|---|---|---|
| Git status/branch | `git -c safe.directory=... status --short --branch` | PASS for inspection; branch `feature/generative-ai`; no commits; all repository content reports untracked |
| Runtime | `node --version; npm --version` | Node `v22.13.0`; npm `11.0.0` |
| Backend tests | `cd Backend; npm test` | **130 passed, 0 failed, 0 skipped, 0 todo**; 115 top-level subtests; duration about 51.5 seconds |
| Backend syntax | `node --check` over `Backend/src/**/*.js` | **29 files checked, 0 failures** |
| Express import/startup validation | `node --input-type=module -e "import('./src/app.js')"` | PASS: `app import ok`; no database connection attempted |
| Frontend lint | `cd Frontend/MetroSangam; npm run lint` | PASS, exit code 0, no ESLint output/errors |
| Frontend production build | Vite build directed to temporary output and removed afterward | PASS; Vite 7.3.8 transformed 134 modules; 572.53 kB minified JS / 169.96 kB gzip; large-chunk warning remains |
| Backend dependency audit | `cd Backend; npm audit --json` | **6 vulnerabilities**: 3 critical, 2 high, 1 moderate |
| Frontend dependency audit | `cd Frontend/MetroSangam; npm audit --json` | **1 low vulnerability** |
| Full backend server startup | Not run | Deliberately not run because `server.js` connects to configured `MONGO_URI`; no isolated external database was authorized |
| Browser E2E | No configured browser test command/framework found | Not available in this repository inspection |

One initial build attempt passed the temporary path as Vite's project-root positional argument and failed to resolve `index.html`; this was a command invocation error, not a project result. The corrected direct Vite build passed as recorded above.

## N. Existing bugs, blockers, and technical risks

### Verified bugs/configuration defects

1. Root `README.md` is materially stale and contradicts the current implementation.
2. `Frontend/MetroSangam/.env.example` uses `VITE_API_URL`, while `src/api/metroApi.js` reads `VITE_API_BASE_URL`.
3. Multiple frontend features hardcode `127.0.0.1:8080`, bypassing the shared API base configuration.
4. `MessagesPage.jsx` hardcodes the Socket.IO origin, creating a separate deployment configuration path.
5. `Backend/.env` contains duplicate `MONGO_URI` assignments; the effective value depends on file order.
6. `/api/health` is liveness-only and does not represent database readiness.
7. There is no graceful shutdown implementation.
8. Matching ignores `segmentLines`, creating a future same-station/different-service ambiguity risk.
9. There are no AI/RAG modules, provider adapters, conversation persistence, knowledge ingestion, embeddings, vector indexes, or citations.

### Delivery and operational blockers

- No commit baseline or CI workflow exists.
- Current dependency audits are non-zero and include critical backend findings.
- The configured remote database was not integration-tested for safety or readiness.
- No frontend unit or browser E2E framework is configured.
- Authenticated frontend behavior is source/build-tested but not proven by a current browser E2E suite.
- The main frontend bundle exceeds Vite's 500 kB warning threshold.

### Scope and data risks

- Static Metro data may age without a source refresh process.
- The partial network and sparse station data make unqualified AI answers unsafe.
- The current memory-only JWT session is not suitable for a long-lived Copilot history without an explicit retention/session design.

## O. Documentation file created

Created the only authorized Step 15.1 deliverable:

`docs/PHASE15_STEP15_1_AI_REPOSITORY_INSPECTION_REPORT.md`

## P. Files changed

### Changed by this task

- `docs/PHASE15_STEP15_1_AI_REPOSITORY_INSPECTION_REPORT.md` — new inspection and readiness report.

### Not changed by this task

- No existing application source files.
- No package manifests or lockfiles.
- No database models or schemas.
- No environment files or credentials.
- No deployment configuration.
- No generated build artifacts retained.
- No Git commit or deployment.

Because the repository has no commits, `git status` lists the pre-existing repository content and the new report together as untracked; that output must not be interpreted as this task modifying all listed files.

## Q. Step 15.1 acceptance criteria verification

| Acceptance criterion | Status | Evidence |
|---|---|---|
| Inspect current repository as primary truth | PASS | Current source, manifests, data, tests, and runtime commands inspected |
| Verify frontend architecture and AI insertion points | PASS | Sections D and H |
| Verify backend architecture and authorization boundaries | PASS | Sections E, G, H, and J |
| Verify database models, indexes, and conversation readiness | PASS | Section F |
| Verify existing route/matching/trip/request/chat services | PASS | Section G and tool table in J |
| Assess RAG/vector readiness without changing schemas | PASS | Section I; no schema changes made |
| Run safe available checks and report actual counts | PASS | Section M: 130 tests, 29 syntax files, 134 build modules, actual audits |
| Avoid production database/destructive tests | PASS | No configured remote MongoDB connection; isolated test suite only |
| Create one documentation deliverable | PASS | Section O |
| Implement AI features | NOT IN SCOPE | Correctly not performed |
| Modify existing application/database code | NOT IN SCOPE | Correctly not performed |

## R. Readiness for Step 15.2

**Ready for Step 15.2 as an architecture/design step, with the following prerequisites recorded for implementation planning:**

1. Normalize the frontend API and Socket.IO configuration before adding AI endpoints.
2. Update or replace the stale README in a separately authorized documentation task.
3. Resolve the duplicate `MONGO_URI` configuration through an explicit owner-approved review.
4. Establish a committed baseline and CI checks.
5. Review and remediate dependency audit findings without automatic fixes.
6. Decide whether the target MongoDB deployment supports vector search; document the decision and index/filter design.
7. Define Copilot conversation retention and privacy rules before adding schemas.
8. Establish verified Metro knowledge-source ownership, refresh cadence, and citation requirements.
9. Design typed, authenticated, allowlisted AI tools around existing deterministic services.
10. Preserve graceful degradation: if provider, embedding, vector search, or knowledge retrieval fails, route planning, trips, matching, requests, chat, and public Metro endpoints must remain operational.

Step 15.2 should not replace the route planner or matching algorithm with an LLM, should not add a Python backend without a documented technical requirement, and should not expand beyond the two approved Generative AI features.
