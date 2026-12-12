# MetroSangam — Phase 13.7 Full Project Audit

**Audit date:** 3 December 2026  
**Audited repository:** `C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam`  
**Git root:** same as audited repository  
**Branch:** `master`  
**Final decision:** **PARTIAL — NOT READY FOR PHASE 14**

## 1. Executive Summary

The intended Desktop repository contains a substantial MetroSangam implementation through Phase 13.6B. Core backend behavior is supported by a strong isolated automated suite: **114 tests passed, 0 failed** after adding six login regression tests. All 41 backend JavaScript files pass syntax validation. The frontend passes ESLint and its production build. Fifteen public/protected API smoke cases behaved as expected. Frontend and backend dependency audits report **0 known vulnerabilities** after safe patch-level remediation.

The project is not yet accepted for Phase 14 because the complete authenticated browser journey was not safely executable without connecting to the configured remote MongoDB, and no isolated database/test account was provided. The interactive map and authenticated passenger-essential panels therefore compiled but were not demonstrated end-to-end in a browser. Several Phase 13 data features are intentionally incomplete: station-pair fare records are empty, first/last train times are not loaded, gate records cover five stations, and facilities records cover one station. These limitations are correctly disclosed by the UI and must remain PARTIAL.

Low-risk defects found during the audit were fixed: a broken production start script, two frontend Hook/lifecycle lint defects, missing standard test/lint scripts, incomplete login coverage, and vulnerable transitive dependencies.

## 2. Actual Project Architecture

| Area | Implementation | Status |
| --- | --- | --- |
| Frontend | React 19, Vite 7, Tailwind CSS 4, React Leaflet | PASS |
| Backend | Node 22, Express 5, Helmet, CORS, rate limiting | PASS |
| Database | MongoDB/Mongoose 9; configured remote URI | PARTIAL |
| Authentication | bcrypt password hashes and short-lived HS256 JWT access tokens | PASS |
| Session lifecycle | JWT held only in React memory; no refresh/logout revocation API | PARTIAL |
| REST APIs | Auth, metro, trips, matching, requests, chat | PASS |
| Realtime | Socket.IO authenticated private rooms and typing state | PASS |
| Maps | Leaflet/OSM, candidate coordinates, journey overlay | PARTIAL |
| Tests | Node built-in test runner; no frontend unit/E2E suite | PARTIAL |

Express and Socket.IO share one HTTP server. Route and matching logic are separated into services. Mongoose models enforce core validation and indexes. The frontend uses a state-driven dashboard rather than URL-addressable application routes.

## 3. Repository Structure

- Actual Git root verified at the requested Desktop directory.
- The repository has no commits; all project files are untracked. This prevents historical diffing and reliable regression attribution.
- Backend and frontend maintain separate packages and lockfiles.
- Frontend commands were run only from `Frontend\MetroSangam`.
- No repository `AGENTS.md` exists.
- `.github/workflows` has no implemented CI workflow.
- Real `.env` files exist in both packages and are ignored. Secret values were not printed or copied.
- Backend `.env` contains two `MONGO_URI` assignments. The effective value is order-dependent and should be reduced to one reviewed entry.

## 4. Technologies and Dependencies

### Backend

Express 5.3, Mongoose 9.12, Socket.IO 4.8.4, bcryptjs 3, jsonwebtoken 9, Helmet 8, CORS, dotenv, and express-rate-limit.

### Frontend

React 19.3, React DOM 19.3, React Router DOM 7.18, Axios, Leaflet 1.9, React Leaflet 5, Socket.IO Client 4.8.4, Tailwind CSS 4.3, Vite 7.3, and ESLint 10.

### Compatibility and scripts

- Node 22.13 satisfies the declared `>=20.19.0` engine.
- Backend scripts now include `dev`, corrected `start`, and `test`.
- Frontend scripts now include `dev`, `build`, `lint`, and `preview`.
- No frontend unit or E2E test framework is configured.
- The production frontend bundle is 572.53 kB minified / 169.96 kB gzip and triggers Vite's 500 kB chunk warning.

## 5. Feature Inventory

| Feature | Status | Evidence |
| --- | --- | --- |
| Registration | PASS | Endpoint tests, hashing, validation, duplicate protection |
| Login | PASS | Six new endpoint regression tests |
| JWT-protected APIs | PASS | Auth, matching, chat, trip/request tests |
| Session persistence/logout | PARTIAL | Memory-only token; sign-out clears local React state |
| Metro routing | PASS | 274 stations, 14 segments, route tests and API smoke |
| Trip creation/listing/cancellation/deletion | PARTIAL | Creation tested; ownership evident; full CRUD browser flow not run |
| Buddy matching | PASS | Consecutive same-direction overlap and time-window tests |
| Join requests | PASS | Send/list/accept/decline/withdraw/concurrency tests |
| Private chat | PASS | REST authorization, persistence mocks, receipts, Socket.IO tests |
| Interactive map | PARTIAL | Build/source verified; authenticated browser rendering blocked |
| Fare slabs | PASS | Public API smoke and UI source inspection |
| Pair fare calculator | PARTIAL | Correct unavailable behavior; verified dataset is empty |
| First/last train | PARTIAL | Direction helper exists; no timetable data |
| Gate guide | PARTIAL | Five supported stations only |
| Facilities | PARTIAL | One published station record only |
| Nearby stations | PARTIAL | Logic/lint/build verified; live permission flow not exercised |
| Last-mile links | PARTIAL | External URL generation exists; no live availability claims |

## 6. Initial Development Features Acceptance

- **PASS:** responsive landing page, authentication modal, dashboard shell, station autocomplete, trip form, requests UI, messages UI, and profile/trips views compile.
- **PASS:** desktop and mobile landing layouts render without horizontal overflow or captured console warnings/errors.
- **PASS:** registration modal has `role="dialog"`, `aria-modal="true"`, associated labels, required fields, autocomplete attributes, and initial email focus.
- **PASS:** unauthenticated “Find Travel Partners” opens the login modal.
- **PARTIAL:** “Explore Routes” still displays a future-feature alert even though routing exists inside the authenticated Find a Buddy page.
- **PARTIAL:** application state is not URL-addressable and disappears on refresh.

## 7. Phase 12 Acceptance

| Requirement | Status | Evidence |
| --- | --- | --- |
| Metro Network API | PASS | 274 unique stations and 14 route segments returned |
| Candidate coordinate GeoJSON | PARTIAL | 270 unique valid Point features; 4 missing |
| Interactive Leaflet map | PARTIAL | Source/build verified; not rendered in authenticated browser flow |
| OpenStreetMap tiles/attribution | PASS | Correct tile URL and contributor attribution in source |
| Station markers/popups/colors | PARTIAL | Implemented and build-tested only |
| Selected journey overlay | PARTIAL | Route fetch, colored segments, markers implemented |
| Automatic route zoom | PARTIAL | `fitBounds` implemented; not browser-demonstrated |
| Route preview/timeline | PARTIAL | Implemented; route API tested; authenticated UI not exercised |
| Interchange guidance | PARTIAL | Implemented with explicit limitations |
| Station details/close behavior | PARTIAL | Implemented; browser interaction not exercised |
| Mobile map rendering | BLOCKED | Requires authenticated dashboard and safe test account |
| Stale/missing response handling | PASS | Abort controllers, request keys, and explicit error states present |

The coordinate audit exactly reproduces the reported counts: **274 network stations, 270 mapped stations, and 4 missing** (`Bhalaswa`, `Deepali Chowk`, `Haiderpur Village`, and `Uttari Pitampura-Prashant Vihar`). `NETWORK_IS_PARTIAL=true` remains preserved. Lines are explicitly disclosed as straight station-to-station visualization, not exact track geometry.

## 8. Phase 13 Acceptance

### 13.1 Metro Fare Information — PASS

The fare-slab API returns six published DMRC reference slabs, weekday and holiday fares, effective date, source URL, notes, and operator exclusions. API and source handling passed. External official-source accuracy was not independently browsed during this audit.

### 13.2 Station-to-Station Fare Lookup — PARTIAL

Validation, canonical routing, unsupported-operator handling, unavailable handling, cache policy, and frontend states exist. `VERIFIED_DMRC_FARES` contains **0 records**, so the feature is not a working fare calculator. It correctly refuses to fabricate a fare.

### 13.3 First & Last Train — PARTIAL

`MetroTrainTimings.jsx` identifies boarding line and next station and links to DMRC. It explicitly states that no verified directional departure times or live arrivals are loaded. No operational timing claim is accepted.

### 13.4 Station Gates — PARTIAL

Five stations have selected published references: Rajiv Chowk, Hauz Khas, Botanical Garden, Rajouri Garden, and Kashmere Gate. Unsupported stations receive a clear fallback. The UI states that records are not live or exhaustive.

### 13.5 Facilities & Accessibility — PARTIAL

All requested facility categories are modeled with `listed`/`unknown` semantics. Only Millennium City Centre Gurugram has a published record; all other stations return unverified/unknown. No live operational claim is made.

### 13.6A Nearby Stations — PARTIAL

Secure-context and geolocation support checks, denial/error states, Haversine distance, nearest-five sorting, walking links, “Use as Source,” and clear-location behavior are implemented. The invalid Hook-name defect was fixed. Permission and device-location behavior were not exercised because granting location was unnecessary and the component is behind authentication.

### 13.6B Last-Mile Connectivity — PARTIAL

The component constructs Google Maps search/direction URLs, validates destination input, uses safe new-tab attributes, and labels links as external searches rather than live vehicle availability. It does not collect live location. Browser link navigation was not exercised.

## 9. API Testing Results

**15/15 temporary local API smoke cases produced the expected result without connecting MongoDB:**

1. Health — 200.
2. Stations — 200, count 274.
3. Network — 200, 274 stations/14 segments/partial warning.
4. Hauz Khas → Rajiv Chowk — 200, ordered Yellow Line route.
5. Reverse route — 200.
6. Case-insensitive lookup — 200.
7. Unknown station — 400.
8. Identical endpoints — 400.
9. Fare slabs — 200.
10. Missing verified pair fare — 200 with `status: unavailable`.
11. Airport Express fare — 200 with `status: unsupported`.
12. Published facility station — 200.
13. Unverified facility station — 200 with unknown values.
14. Unknown API endpoint — 404.
15. Protected trips without JWT — 401.

Authenticated API behavior is additionally covered by isolated mock-backed tests.

## 10. Authentication and Authorization Results

| Check | Status |
| --- | --- |
| Registration validation/hash/no hash disclosure | PASS |
| Duplicate email rejection | PASS |
| Login success/token verification | PASS |
| Case-normalized login | PASS |
| Wrong/unknown credentials use same error | PASS |
| JWT signature, expiry, issuer, audience, algorithm | PASS |
| Missing/invalid/expired token rejection | PASS |
| Protected route enforcement | PASS |
| User-specific matching/request/chat isolation | PASS |
| Logout/token revocation | PARTIAL |
| Refresh/session persistence | NOT IMPLEMENTED |

JWT secrets must be at least 32 bytes. Passwords use bcrypt cost 12. Access tokens default to 15 minutes. Logout is client-side state clearing; an already-issued token remains valid until expiry.

## 11. MongoDB Testing Results

- Models, validation, ownership fields, timestamps, and useful uniqueness/query indexes exist.
- The configured MongoDB endpoint is remote, not local.
- No collection was reset, deleted, or modified by this audit.
- All database-dependent tests use isolated mocks rather than the configured database.
- A real connection/ping and real persistence E2E are **BLOCKED** until an explicitly isolated test database is provided.
- Duplicate `MONGO_URI` definitions in `.env` are a configuration risk; no secret value was disclosed or modified.

## 12. Metro Routing and Matching Results

- Actual catalog: **274 unique station names**.
- Actual route segments: **14**.
- Automated route/network tests cover legacy aliases, case-insensitive names, reverse routes, branches, Pink closure, Magenta separation, Airport Express, Aqua isolation, interchange details, unknown stations, and identical endpoints.
- `segmentLines` length/order is validated through returned route evidence.
- Matching uses the longest consecutive same-direction station substring, requires at least three shared stations, rejects reverse/nonconsecutive trips, and applies a ±60 minute window.
- Match score is explicitly labeled heuristic: 70% route similarity and 30% time similarity.
- Backend request creation independently re-evaluates compatibility; the client cannot bypass matching rules.
- **PARTIAL risk:** matching compares station sequences, not `segmentLines`; future overlapping services should add line-segment identity tests to prevent same-station/different-train false matches.

## 13. Socket.IO and Chat Results

**PASS in 43 chat/socket/model-related automated checks within the combined suite.** Tested behavior includes JWT socket authentication, accepted-conversation membership, unrelated-user rejection, private rooms, message validation, persistence mocks, history, pagination, message receipts, sender spoof prevention, room-targeted notifications, typing start/stop, throttling, timeout, disconnect cleanup, and multiple tabs.

The REST message route is limited to 30 messages/minute and receipts to 60/minute. Socket typing is throttled at 250 ms with 2.2-second inactivity expiry. Full two-browser live MongoDB/Socket.IO E2E remains BLOCKED by the lack of an isolated database and test accounts.

## 14. Frontend UI/UX Results

### Browser scenarios: 5

- Desktop landing layout: PASS.
- Mobile 376×785 layout: PASS.
- Registration modal semantics/labels/focus: PASS.
- Unauthenticated partner matching gate: PASS.
- Route placeholder alert: PASS, but indicates incomplete public route integration.

No captured browser console errors or warnings occurred. The implemented Find a Buddy page is very long: create trip, route preview, map, nearby stations, fare guide, fare lookup, train timing, trip selection, and results are stacked sequentially. Recommended improvement before public release: group passenger essentials in tabs/accordions or a “Journey tools” section with progressive disclosure, while keeping Create Trip and Find Matches prominent.

## 15. Mobile Responsiveness

- Observed mobile inner viewport: 376×785.
- Horizontal overflow: false.
- Feature grid collapses to one column.
- Sign-in, registration, route, and partner CTAs remain visible.
- Dashboard navigation uses horizontal scrolling on small screens by design.
- Authenticated dashboard/map/chat mobile flows: BLOCKED without safe account/database setup.

## 16. Security Findings

### Fixed

| Severity | Finding | Resolution |
| --- | --- | --- |
| Critical | `cross-spawn@7.0.6` Windows command injection in frontend tooling | Updated to 7.1.2 |
| High | `ws` automatic-pong memory exhaustion in client/server trees | Updated/overridden to 8.23.1 |
| High | affected `engine.io`/`socket.io-adapter` transitive versions | Non-forced patch update |

Final audits: frontend **0 vulnerabilities across 280 dependencies**; backend **0 vulnerabilities across 123 reported dependencies**.

### Positive controls

Helmet, explicit CORS origin, 20 kB JSON limit, auth/request/match/message/receipt rate limits, bcrypt, constrained JWT verification, server-derived identities, ObjectId validation, field selection, and generic production 500 responses are present. No `dangerouslySetInnerHTML` use was found. External links use `noopener noreferrer`.

### Remaining risks

- No global API rate limit; public route/network endpoints can be computationally abused.
- No token revocation/refresh mechanism.
- Remote MongoDB configuration was not integration-tested.
- Duplicate `MONGO_URI` configuration should be removed manually after verifying which value is intended.
- No automated secret scanning or CI security job exists.

## 17. Performance Findings

- Frontend bundle exceeds Vite's recommended 500 kB chunk threshold: 572.53 kB minified.
- Leaflet/map and authenticated feature code are loaded in the main bundle. Route-level/lazy component splitting is the clearest evidence-backed optimization.
- Metro network and fare/facility APIs use five-minute public cache headers.
- Route, fare, timing, map, and overlay fetches use abort controllers and/or response keys to prevent stale updates.
- Matching is O(n×m) per candidate and queries up to 200 candidate trips; acceptable for current scale but should be profiled with realistic data.
- Message history and trip lists are paginated/bounded.

## 18. Bugs Identified

1. Backend `start` script referenced misspelled `src/srver.js` — fixed.
2. `useStationAsSource` was incorrectly named like a Hook and called inside a callback — fixed.
3. `RoutePreview` synchronously reset state inside an effect, failing React Hooks lint — fixed.
4. Backend lacked a standard test script — fixed.
5. Frontend lacked a standard lint script — fixed.
6. Login behavior lacked focused automated coverage — fixed with six tests.
7. Frontend/backend transitive vulnerabilities — fixed.
8. Duplicate remote `MONGO_URI` entries — open; credentials were deliberately not modified.
9. Public route CTA remains a placeholder — open product integration gap.
10. No committed Git baseline or CI — open delivery risk.

## 19. Bugs Fixed

- Corrected backend production entry point.
- Renamed the nearby-station source handler to a normal event function.
- Deferred route-preview reset state through a cancellable timer and preserved stale-request cancellation.
- Added backend `npm test` and frontend `npm run lint` scripts.
- Added six authentication login regression tests.
- Applied non-forced dependency security patches and a patch-level `ws` override.

All fixes passed the complete 114-test backend suite, frontend lint, frontend build, and both final audits.

## 20. Files Modified

- `Backend/package.json`
- `Backend/package-lock.json`
- `Backend/test/authLogin.test.js`
- `Frontend/MetroSangam/package.json`
- `Frontend/MetroSangam/package-lock.json`
- `Frontend/MetroSangam/src/components/metro/NearbyMetroStations.jsx`
- `Frontend/MetroSangam/src/components/metro/RoutePreview.jsx`
- `docs/PHASE13_FULL_PROJECT_AUDIT.md`

No `.env`, database record, credential, or production deployment was modified.

## 21. Pending Features and Dependencies

- Isolated MongoDB test environment and seeded E2E accounts.
- Authenticated Playwright flow covering registration/login → trip → match → request → accept → chat.
- Frontend unit/component tests for maps and passenger essentials.
- Verified station-pair fare records.
- Official directional first/last train dataset.
- Broader gate and facility coverage.
- Public route-exploration integration.
- Persistent/refreshable session design if required by product goals.
- CI workflow and committed baseline.

## 22. Test Coverage and Executed Commands

| Check | Result |
| --- | --- |
| Backend syntax validation | 41 files, 0 failures |
| Backend automated suite | 114 passed, 0 failed/skipped/todo |
| Frontend ESLint | PASS, 0 errors |
| Frontend production build | PASS, 134 modules |
| Public/protected API smoke | 15 expected results |
| Browser scenarios | 5 passed within available unauthenticated scope |
| Frontend dependency audit | 0 vulnerabilities |
| Backend dependency audit | 0 vulnerabilities |
| Live remote MongoDB integration | BLOCKED for safety |
| Authenticated full-browser E2E | BLOCKED by isolated DB/account dependency |

Representative commands:

```text
node --check <41 backend files>
npm test
npm run lint
npm run build
npm audit --json            # separately in frontend and backend
npm run dev -- --host 127.0.0.1
```

## 23. Risks Before Public Deployment

### Blocking

- No clean authenticated E2E run against an isolated database.
- Interactive map, request, and chat flows have not been proven in a real multi-browser session.
- Remote database configuration has not been safety-reviewed or integration-tested.
- Repository has no commits or CI.

### Important known limitations

- Partial candidate metro network and coordinates.
- Empty verified fare-pair dataset.
- No first/last timetable data.
- Sparse gates/facilities.
- Main frontend bundle warning.
- Memory-only session and no token revocation.

## 24. Recommendations Before Phase 14

1. Create a disposable test MongoDB database with separate credentials and seed two or three synthetic riders.
2. Run Playwright E2E across the complete journey and mobile/desktop map/chat flows.
3. Commit the repository, add CI for backend tests, frontend lint/build, audits, and E2E.
4. Resolve duplicate `MONGO_URI` entries without exposing or rotating credentials unnecessarily.
5. Lazy-load dashboard, map, and chat modules to reduce the initial bundle.
6. Add line-segment identity to matching tests before topology expands.
7. Keep Phase 13 data features visibly PARTIAL until independently verified data is loaded.
8. Integrate the existing route planner into the public “Explore Routes” CTA.

## 25. Final Acceptance Decision

**PARTIAL — DO NOT BEGIN PHASE 14 AS A PUBLIC-RELEASE MILESTONE YET.**

The backend automated quality gate, frontend build/lint gate, core authentication logic, trip creation, routing, matching, requests, and authorized chat logic all pass their available automated checks. No unresolved dependency vulnerability remains.

However, the acceptance brief requires demonstrated interactive map rendering, route highlighting, station details, passenger essentials, and the complete authenticated user journey. Those flows could not be safely proven end-to-end without an isolated database and accounts. Phase 13 fare/timing/gate/facility data also remains intentionally incomplete. Once the isolated E2E environment is supplied and those browser flows pass, the project can be reconsidered for Phase 14 readiness without repeating the already-green unit/API/security checks.
