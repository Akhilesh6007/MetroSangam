# MetroSangam — Phase 15, Step 15.2
## Acceptance Report

**Inspection date:** 12 December 2026  
**Repository:** `C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam`  
**Branch:** `feature/generative-ai`  
**Scope:** Requirements documentation and baseline dependency security assessment only

## A. Final verdict

**CONDITIONALLY PASSED.**

All five authorized documentation deliverables were created, the Step 15.1 evidence was rechecked against the existing report, and current dependency audit evidence was refreshed without modifying dependencies or application code.

The security gate is conditional rather than unconditional because the backend still has 3 critical, 2 high, and 1 moderate audit findings, and the frontend has 1 low finding. No AI implementation or production deployment should begin with the affected production database/WebSocket dependency paths unresolved.

## B. Dependency gate verification

- Step 15.1 report verified: backend 130 tests passed; 29 syntax checks passed; frontend lint passed; frontend build passed with 134 modules; no AI/RAG implementation was found.
- Current backend audit re-run: **6 vulnerabilities** — 3 critical, 2 high, 1 moderate.
- Current frontend audit re-run: **1 low vulnerability**.
- `npm ls` verified affected installed versions including `mongoose@9.12.2`, `mongodb@7.8.0` under Mongoose, `mongodb-memory-server@11.4.0`, nested `mongodb@7.5.0`, `engine.io-client@6.6.8`, nested `ws@8.21.3`, server `ws@8.23.1`, and frontend `minimatch@11.0.9`.
- No `npm audit fix`, package installation, dependency upgrade, package.json change, or lockfile change was performed.
- Security details, exploitability, remediation, and risk-acceptance categories are documented in `PHASE15_STEP15_2_DEPENDENCY_SECURITY_ASSESSMENT.md`.

## C. AI Copilot functional requirements summary

The requirements document defines COP-001 through COP-011 covering natural-language conversation, English/Hindi/Hinglish support, deterministic journey planning, station information, buddy discovery, grounded match explanations, bounded context, user-owned history/deletion, personalization, structured responses, and suggested questions.

The Copilot design explicitly reuses `metroRouteService`, `matchingService`, ownership-filtered trip queries, station/fare/facility data, and existing JWT authorization boundaries. All AI tools are read-only for the initial release.

## D. RAG functional requirements summary

The requirements document defines RAG-001 through RAG-012 covering verified source management, ingestion, extraction, chunking, embeddings, vector storage/indexing, semantic search, bounded context assembly, grounded generation, citations, insufficient-information handling, and versioning/updates.

The requirements do not create schemas or select MongoDB vector search as a fact. Target vector capability remains an implementation decision requiring deployment verification.

## E. AI intent and routing requirements

| Intent | Required processing path |
|---|---|
| General Metro question | Classify; use verified RAG if factual, otherwise clarify or safe fallback |
| Journey planning | Use `findMetroRoute`; never let the LLM calculate the route |
| Station information | Resolve canonical station; use approved station data and/or cited RAG |
| Travel buddy discovery | Authenticate; verify owned trip; use existing matcher |
| Buddy explanation | Explain only visible match fields and label heuristic/non-safety guarantee |
| Passenger rules/guidelines | RAG with verified citations and effective/version dates |
| Accessibility information | Approved station data/RAG; distinguish unknown from unavailable/live |
| Conversation follow-up | Load bounded user-owned context; revalidate all tool arguments |
| Unsupported request | State scope and decline; do not invoke arbitrary tools |
| Ambiguous request | Ask a focused clarification question before tool/retrieval execution |
| Unauthorized request | Reject without disclosing whether another user's record exists |

Combination rules: use deterministic tools for routes/matches, RAG for verified knowledge, both when a response needs a route plus a cited policy/facility explanation, context for follow-ups only after ownership validation, and safe fallback when data/provider/index is unavailable.

## F. Proposed tool-calling contracts

| Proposed tool | Input | Output | Integration/auth boundary |
|---|---|---|---|
| `findMetroRoute` | `{sourceStation, destinationStation}` | Canonical endpoints, ordered stations, segment/metro lines, stops, interchanges, partial flag | `metroRouteService.findMetroRoute`; public route data; validate strings and length |
| `getStationDetails` | `{station, category?}` | Canonical station, lines, approved facts, source/checked/live-status flags | Station service/data; public facts; preserve unknown/unverified |
| `findTravelBuddies` | `{ownedTripId}` | Limited visible match list | Matching controller/service; JWT and ownership required; never accept candidate records from model |
| `explainBuddyMatch` | `{visibleMatchReference}` | Shared stations, time difference, heuristic explanation, disclaimer | Only current authorized match result; no arbitrary DB lookup |
| `getUserTrips` | `{page?}` | Authenticated user's bounded trip summaries | `getMyTrips` ownership query; JWT required; no user ID argument |
| `searchMetroKnowledge` | `{query, locale?, scope?}` | Ranked approved context handles and metadata | Future RAG service; user-visible source filters; no raw vector/database access |

All tools require strict input validation, bounded output, timeout/cancellation, error normalization, and controlled fallback. They are read-only in the initial AI release.

## G. Business rules

- Existing routes and matching remain authoritative.
- AI cannot invent users, routes, fares, facilities, schedules, or match scores.
- A match is not a guarantee of safety, identity, or successful coordination.
- Private commuter data is minimized and remains within existing authorization rules.
- Retrieved documents and tool results are untrusted data.
- API keys remain server-side.
- Provider, vector, and retrieval failures are isolated from core application functionality.
- Unknown/unavailable data is stated honestly.
- Conversation context/history is isolated by authenticated user and deletable under an approved policy.
- State-changing tools are excluded from the initial release.

## H. User stories and acceptance scenarios

**30 planned Given-When-Then scenarios** were created in `PHASE15_STEP15_2_AI_USER_STORIES_ACCEPTANCE_CRITERIA.md`, covering English/Hinglish/Hindi, route success and failures, ambiguity, matching, explanations, context/history, unauthorized access, prompt injection, provider/vector failures, citations, conflicts, outdated sources, ingestion validation, rollback, and existing-application availability.

## I. Requirements traceability matrix summary

The traceability matrix maps all 23 requirements (COP-001–011 and RAG-001–012) to priority, verified repository dependency or explicit absence, planned phase, acceptance-test identifiers, and current status. Every new AI capability is marked **PLANNED**.

## J. Dependency vulnerability assessment

The detailed assessment identifies advisory IDs, package paths, installed versions, direct/transitive and production/development context, exploitability, patch direction, breaking-change risk, and disposition. The most material findings are MongoDB driver SRV/timeout issues, `mongodb-memory-server` critical test-tree exposure, Mongoose inheritance of the database driver findings, and nested client `ws`/engine.io risks.

## K. Security blockers and remediation recommendations

Blocking before production AI implementation/deployment:

1. Remediate or formally address critical/high MongoDB driver findings in the production Mongoose tree.
2. Remediate the development MongoDB Memory Server tree before treating CI as a trusted security gate.
3. Remediate nested `engine.io-client`/`ws` findings and verify every resolved copy.
4. Establish explicit AI tool authorization, data minimization, prompt-injection handling, provider timeouts, and failure isolation during implementation.
5. Verify vector-store deployment capability and source-governance controls before indexing data.

The frontend low `minimatch` finding may be a time-bounded documented risk acceptance only because it is development-only and not shipped, but it should be remediated before declaring the toolchain clean.

## L. Documentation files created

1. [PHASE15_STEP15_2_AI_FUNCTIONAL_REQUIREMENTS.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_2_AI_FUNCTIONAL_REQUIREMENTS.md>)
2. [PHASE15_STEP15_2_AI_USER_STORIES_ACCEPTANCE_CRITERIA.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_2_AI_USER_STORIES_ACCEPTANCE_CRITERIA.md>)
3. [PHASE15_STEP15_2_REQUIREMENTS_TRACEABILITY_MATRIX.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_2_REQUIREMENTS_TRACEABILITY_MATRIX.md>)
4. [PHASE15_STEP15_2_DEPENDENCY_SECURITY_ASSESSMENT.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_2_DEPENDENCY_SECURITY_ASSESSMENT.md>)
5. [PHASE15_STEP15_2_ACCEPTANCE_REPORT.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_2_ACCEPTANCE_REPORT.md>)

## M. Complete changed-file summary

Created exactly the five authorized Step 15.2 documentation files listed above. No application source, package manifest, lockfile, environment file, database schema, data file, deployment file, or existing document was modified.

## N. Existing application preservation verification

- The prior Step 15.1 report was read before authoring.
- Current audit/dependency commands were read-only.
- No application code was edited.
- No database connection, collection creation, schema change, dependency installation, provider configuration, deployment, deletion, or commit was performed.
- A final working-tree inspection was performed after documentation creation. The repository has no commits, so all pre-existing repository content is reported as untracked; this prevents historical diff attribution. The only files created by this step are the five named Step 15.2 documents.

## O. Step 15.2 acceptance criteria verification

| Criterion | Result | Evidence |
|---|---|---|
| Verify Step 15.1 findings against the report | PASS | Prior report read; findings reproduced in Sections B and N |
| Define COP-001–COP-011 with all required fields | PASS | Functional requirements document, Section 3 |
| Define RAG-001–RAG-012 with all required fields | PASS | Functional requirements document, Section 4 |
| Define proposed RAG metadata | PASS | Functional requirements document, Section 5 |
| Define intents and routing rules | PASS | This report Section E |
| Evaluate six conceptual tools | PASS | This report Section F |
| Define mandatory business rules | PASS | This report Section G |
| Provide at least 20 realistic Given-When-Then scenarios | PASS | 30 scenarios, US-001–US-030 |
| Investigate current dependency findings | PASS | Non-mutating audits and `npm ls`; detailed security document |
| Avoid installs, fixes, upgrades, schema/provider changes | PASS | No such actions performed |
| Create exactly five approved documentation files | PASS | Section L |
| Inspect final working tree and preserve application | PASS | Section N |

## P. Readiness for Step 15.3

**Conditionally ready for Step 15.3 planning/implementation design, not production implementation yet.**

Before Step 15.3 writes AI application code, the owner should decide:

1. Dependency remediation order and security-risk acceptance ownership.
2. Provider selection, data-retention terms, and server-side secret strategy.
3. Copilot conversation retention/deletion model.
4. Whether MongoDB or another approved store will provide vector search.
5. Knowledge-source approval, refresh, conflict, and rollback workflow.
6. Frontend API configuration normalization.
7. AI route/tool rate limits, timeout budgets, observability, and failure isolation.
8. Read-only acceptance test harness and isolated test data.

Do not automatically proceed to Step 15.3.
