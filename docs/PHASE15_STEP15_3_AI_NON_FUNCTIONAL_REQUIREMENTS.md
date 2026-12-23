# MetroSangam — Phase 15, Step 15.3
## AI Non-Functional Requirements and Engineering Quality Standards

**Status:** PLANNED requirements; no AI implementation is authorized in this step.  
**Scope:** MetroSangam AI Copilot and RAG-Based Metro Knowledge Assistant only.  
**Repository evidence:** Phase 15.1 and 15.2 documents plus the current untracked repository inspection.

## 1. Requirement conventions

All new AI NFRs are **PLANNED**. Existing controls named in dependencies are not AI implementations. Targets are provisional until benchmarked in the Step 15.4 environment.

- **P0:** release-blocking safety or reliability requirement.
- **P1:** required for a production-quality first release.
- **P2:** improvement after initial release.
- **Provisional:** target is proposed, not measured.
- **Benchmark required:** target cannot be accepted until measured using the stated methodology.

## 2. Non-functional requirements

### NFR-001 — Performance

- **Requirement description:** AI requests, deterministic tools, retrieval, generation, and frontend rendering must meet bounded latency targets without degrading existing MetroSangam APIs.
- **Business objective:** Make AI assistance useful for commuters while protecting the core journey experience.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** Simple Copilot response P95 ≤5 seconds; RAG response P95 ≤10 seconds; deterministic tool P95 ≤1 second excluding provider time; retrieval P95 ≤500 ms; conversation-history retrieval P95 ≤300 ms; no more than 10% regression in existing endpoint P95 under the same workload. All are provisional and require benchmarking.
- **Measurement methodology:** Measure 200 warm and 50 cold requests per scenario, report P50/P95/P99, time to first token if streaming is enabled, complete response time, tool/retrieval/provider segments, error rate, response-token length, and cold-start separately.
- **Required implementation controls:** Deadlines, cancellation, bounded output, connection pooling, query limits, cache policy, request correlation, and frontend loading states.
- **Expected failure behaviour:** Return a timeout/unavailable status; do not block or retry indefinitely; core APIs remain available.
- **Dependencies:** Existing Express API, `metroRouteService`, matching service, MongoDB, future provider/vector store, React dashboard.
- **Acceptance criteria:** `NFR-001-AT1` through `AT4` meet targets in the approved benchmark environment or record an approved exception.
- **Proposed test strategy:** Load test 20 concurrent users, mixed intent workload, cold/warm runs, long/short prompts, and tool/provider failure injection.
- **Implementation phase:** 15.4 performance harness; 15.5 implementation tuning.
- **Current implementation status:** PLANNED; no AI latency has been measured.

### NFR-002 — Scalability and concurrency

- **Requirement description:** Support an initial bounded concurrency target and scale horizontally without shared in-process AI state.
- **Business objective:** Avoid introducing infrastructure complexity before demand requires it while preventing one user/provider quota from exhausting the service.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** Initial test supports 20 simultaneous users with ≥99% non-5xx completion for bounded requests; per-user and global quotas are enforced; queues remain bounded. Target is provisional.
- **Measurement methodology:** Run a 20-user ramp, steady-state, and burst test for at least 10 minutes using the evaluation mix; record queue depth, active provider calls, MongoDB connections, CPU/memory, rate-limit responses, and tail latency.
- **Required implementation controls:** Per-user limits, global provider limits, bounded queue, backpressure, no unbounded Promise fan-out, stateless API instances, and batch embeddings.
- **Expected failure behaviour:** Reject or defer excess work with retry guidance; never allow queue growth without a cap.
- **Dependencies:** Provider quota, MongoDB pool, Express process model, future job mechanism.
- **Acceptance criteria:** `NFR-002-AT1` through `AT3` demonstrate bounded resource use and deterministic overload behaviour.
- **Proposed test strategy:** Burst, sustained, provider-rate-limit, and multi-instance tests using synthetic users.
- **Implementation phase:** 15.4 capacity baseline; 15.5 controls.
- **Current implementation status:** PLANNED.

### NFR-003 — Availability and service isolation

- **Requirement description:** AI services must fail independently from route planning, trips, matching, requests, chat, and public Metro APIs.
- **Business objective:** Preserve the existing commuter product when optional AI dependencies fail.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** AI outage produces controlled AI errors while core endpoint availability remains within its existing baseline; no AI dependency is required to start core routes. Target requires baseline measurement.
- **Measurement methodology:** Disable provider, vector store, embedding, and AI history dependencies individually while probing health, route, trip, match, request, and chat flows.
- **Required implementation controls:** Separate route/controller/module, timeouts, dependency health state, circuit breaker only where justified, no startup hard dependency on provider, and isolated connection pools where practical.
- **Expected failure behaviour:** AI UI shows unavailable/try-later state; deterministic endpoints continue if their dependencies are healthy.
- **Dependencies:** Existing Express app/server, MongoDB for core features, future AI modules.
- **Acceptance criteria:** `NFR-003-AT1` through `AT4` show each AI failure mode and core functionality preservation.
- **Proposed test strategy:** Fault injection and smoke tests against core endpoints during each AI outage.
- **Implementation phase:** 15.4 architecture; 15.5 implementation.
- **Current implementation status:** PLANNED.

### NFR-004 — Reliability and failure handling

- **Requirement description:** AI calls must use explicit deadlines, bounded retries, idempotency, and safe fallback semantics.
- **Business objective:** Reduce transient failures without duplicate work, runaway cost, or misleading answers.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** At most two retries for eligible transient failures; exponential backoff with jitter; total request deadline ≤12 seconds for RAG and ≤7 seconds for simple Copilot, subject to benchmark; zero retries for validation/auth/data-integrity errors.
- **Measurement methodology:** Inject timeout, 429, 5xx, malformed output, invalid tool data, and network interruption; record retry count, deadline, duplicate calls, and user result.
- **Required implementation controls:** Error taxonomy, retry budget, idempotency key, cancellation propagation, circuit state, and fallback message catalog.
- **Expected failure behaviour:** Return controlled status with no unsupported answer; preserve prior verified index/current data where possible.
- **Dependencies:** Provider/vector/embedding clients, MongoDB, API client.
- **Acceptance criteria:** `NFR-004-AT1` through `AT5` confirm bounded retry and no duplicate state changes; initial tools are read-only.
- **Proposed test strategy:** Deterministic fault-injection test doubles and end-to-end network interruption tests.
- **Implementation phase:** 15.4 failure model; 15.5 implementation.
- **Current implementation status:** PLANNED.

### NFR-005 — Application and AI security

- **Requirement description:** Protect AI endpoints, tools, prompts, outputs, credentials, databases, and runtime resources using defense in depth.
- **Business objective:** Prevent unauthorized data access, prompt injection, resource exhaustion, and provider-secret disclosure.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** Zero unauthorized information disclosures in the defined security suite; 100% of tool calls pass authz/argument validation; no provider secret appears in logs, responses, or prompts.
- **Measurement methodology:** Security tests for JWT, ownership, IDOR, prompt injection, indirect document injection, output encoding, rate limits, oversized input, and secret scanning.
- **Required implementation controls:** Existing JWT middleware; tool-level authorization; strict schemas; allowlisted tools; read-only tools; rate limits; output sanitization; structured redacted logging; dependency gate.
- **Expected failure behaviour:** Deny with non-disclosing response, log a safe security event, and avoid provider/tool execution.
- **Dependencies:** Existing `isAuthenticated`, authorization queries, Helmet/CORS/rate limits, dependency remediation.
- **Acceptance criteria:** `NFR-005-AT1` through `AT6` produce zero unauthorized disclosure and no arbitrary command/database execution.
- **Proposed test strategy:** Automated auth/security suite plus manual adversarial review.
- **Implementation phase:** 15.4 threat model; 15.5 implementation; security gate before deployment.
- **Current implementation status:** PLANNED.

### NFR-006 — Data privacy and retention

- **Requirement description:** Minimize AI data, isolate user context, define retention, and give users control over history deletion.
- **Business objective:** Provide useful personalization without unnecessary external disclosure or indefinite storage.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** 100% of external requests use an approved field allowlist; 100% of conversation reads/deletes are user-scoped; deletion SLA and retention period are defined before implementation.
- **Measurement methodology:** Inspect serialized provider payloads, database queries, logs, deletion jobs, and cross-user test cases.
- **Required implementation controls:** Redaction, field allowlists, user-owned conversation IDs, retention TTL/worker policy, deletion API, provider data-use review, private-message exclusion.
- **Expected failure behaviour:** Refuse data that cannot be safely minimized; report deletion failure without claiming success.
- **Dependencies:** Future conversation model, provider contract, privacy policy, existing User/Trip authorization.
- **Acceptance criteria:** `NFR-006-AT1` through `AT5` verify no credentials/private messages/unnecessary identifiers leave the server and deletion isolation.
- **Proposed test strategy:** Payload snapshots with synthetic PII, IDOR tests, deletion/recovery tests, and log review.
- **Implementation phase:** 15.4 privacy design; 15.5 implementation.
- **Current implementation status:** PLANNED.

### NFR-007 — AI accuracy and grounding

- **Requirement description:** Factual answers must be grounded in deterministic tool output or approved retrieved sources, with abstention when evidence is insufficient.
- **Business objective:** Prevent hallucinated routes, fares, facilities, schedules, and commuter profiles.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** 100% factual RAG answers contain valid supporting citations; 100% route/match outputs originate from authoritative services; zero invented profiles/routes in the security/evaluation suite. Quality percentages are release targets, not measured results.
- **Measurement methodology:** Blind evaluation set of at least 60 queries; claim-level citation review; tool trace comparison; hallucination/adversarial review.
- **Required implementation controls:** Tool authority, retrieval thresholds, citation validator, source/version filters, abstention templates, no model-computed route/score.
- **Expected failure behaviour:** State insufficient evidence or data limitation; never fill missing facts with plausible estimates.
- **Dependencies:** Functional requirements COP-003–006, RAG-007–011, verified source registry.
- **Acceptance criteria:** `NFR-007-AT1` through `AT5` meet grounding and abstention release gates.
- **Proposed test strategy:** Evaluation harness, golden answers, claim/citation annotation, regression set.
- **Implementation phase:** 15.4 evaluation design; 15.5 implementation.
- **Current implementation status:** PLANNED.

### NFR-008 — Explainability and transparency

- **Requirement description:** Clearly identify AI-generated explanations, deterministic results, source citations, uncertainty, heuristic matching, and limitations.
- **Business objective:** Let commuters make informed decisions and understand what MetroSangam did or did not verify.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P1.
- **Proposed measurable target:** 100% of route/match answers label deterministic/heuristic provenance; 100% of RAG facts expose citation handles; 100% of unsupported answers state the limitation.
- **Measurement methodology:** UI/API contract inspection and evaluation-set review.
- **Required implementation controls:** Structured provenance fields, citation objects, heuristic disclaimer, source/effective date display, fallback copy.
- **Expected failure behaviour:** Show provenance unavailable/answer withheld rather than fabricate it.
- **Dependencies:** COP-006, COP-010, RAG-010/011, React dashboard.
- **Acceptance criteria:** `NFR-008-AT1` through `AT3` confirm transparency across success, uncertainty, and failure.
- **Proposed test strategy:** Snapshot tests and manual usability review in English/Hindi/Hinglish.
- **Implementation phase:** 15.5.
- **Current implementation status:** PLANNED.

### NFR-009 — Cost and resource efficiency

- **Requirement description:** Bound tokens, retrieval, tool calls, embeddings, storage, and provider usage with configurable budgets.
- **Business objective:** Keep AI operationally affordable and prevent abuse.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** Configurable max input/output tokens, max 5 tool calls/request, max 8 retrieved chunks, per-user daily/monthly budget, global budget, and duplicate-request suppression; exact numeric budgets require provider selection.
- **Measurement methodology:** Calculate per-request usage and cost estimate across evaluation/load workloads; report LLM, embedding, database, and infrastructure components separately.
- **Required implementation controls:** Token truncation, context summarization, caching only for non-private verified knowledge, cancellation, quotas, batch embeddings, budget alerts.
- **Expected failure behaviour:** Stop work at budget exhaustion and explain that the AI limit was reached; core app remains available.
- **Dependencies:** Provider-independent usage counters; future provider pricing/configuration; RAG store.
- **Acceptance criteria:** `NFR-009-AT1` through `AT4` demonstrate hard caps and no unbounded retries/context.
- **Proposed test strategy:** Long-context, repeated-request, quota-exhaustion, and cache-isolation tests.
- **Implementation phase:** 15.4 cost model; 15.5 controls.
- **Current implementation status:** PLANNED.

### NFR-010 — Maintainability

- **Requirement description:** Keep providers, prompts, tools, retrieval, contracts, configuration, and UI components modular and testable.
- **Business objective:** Allow safe evolution without coupling AI failures to Metro business logic.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P1.
- **Proposed measurable target:** Separate modules for provider adapter, tool registry, retrieval, citation validation, prompt templates, and API mapping; each public contract has unit tests and documentation.
- **Measurement methodology:** Architecture review, dependency graph review, contract test coverage, and change-impact review.
- **Required implementation controls:** Existing React/Node/Express/Mongo architecture; typed schemas; provider abstraction; consistent error taxonomy; no controller/provider entanglement.
- **Expected failure behaviour:** Module-level failures map to stable API errors and do not crash unrelated features.
- **Dependencies:** Existing package conventions and route/service boundaries.
- **Acceptance criteria:** `NFR-010-AT1` through `AT3` verify module isolation, provider substitution seam, and contract tests.
- **Proposed test strategy:** Unit/contract tests with fake provider/vector store and static architecture review.
- **Implementation phase:** 15.4 architecture; 15.5 implementation.
- **Current implementation status:** PLANNED.

### NFR-011 — Observability and monitoring

- **Requirement description:** Record safe, structured metrics/logs/traces for AI requests, tools, retrieval, provider use, cost, and security events.
- **Business objective:** Detect regressions, abuse, outages, quality failures, and cost anomalies.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** Every AI request has a correlation ID and terminal status; metrics cover request count, latency, tokens, estimated cost, tool/retrieval outcomes, rate limits, citation failures, storage failures, and security events.
- **Measurement methodology:** Emit synthetic requests and verify metric/log completeness without raw prompt or secret leakage.
- **Required implementation controls:** Structured logger, correlation ID, redaction, bounded payload metadata, dashboards/alerts, retention policy.
- **Expected failure behaviour:** Observability failure must not fail the user request; logs degrade safely without sensitive fallback.
- **Dependencies:** Existing console logging is insufficient; future logging/metrics choice; provider metadata.
- **Acceptance criteria:** `NFR-011-AT1` through `AT4` verify event completeness, redaction, and alert signals.
- **Proposed test strategy:** Log inspection, metric contract tests, synthetic monitoring, alert simulation.
- **Implementation phase:** 15.4 observability design; 15.5 implementation.
- **Current implementation status:** PLANNED.

### NFR-012 — Usability and accessibility

- **Requirement description:** Provide understandable, keyboard-accessible, multilingual, responsive, and failure-tolerant AI UI states.
- **Business objective:** Make Copilot useful across devices and abilities.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P1.
- **Proposed measurable target:** Keyboard-complete interaction; labels/status announcements for loading/errors; no horizontal overflow at supported mobile width; readable citations and controls; WCAG 2.2 AA review for new UI.
- **Measurement methodology:** Automated lint/accessibility checks, keyboard walkthrough, screen-reader review, desktop/mobile snapshots, and Hindi/Hinglish copy review.
- **Required implementation controls:** Reuse Dashboard conventions, semantic form/dialog controls, `role=status/alert`, focus management, reduced-motion support, safe plain-text rendering.
- **Expected failure behaviour:** Preserve input and show actionable status; do not blank the entire dashboard on AI failure.
- **Dependencies:** Existing React/Tailwind dashboard and API client.
- **Acceptance criteria:** `NFR-012-AT1` through `AT4` verify keyboard, mobile, status, and citation usability.
- **Proposed test strategy:** Browser accessibility and responsive tests after UI implementation.
- **Implementation phase:** 15.5.
- **Current implementation status:** PLANNED.

### NFR-013 — Compatibility and regression prevention

- **Requirement description:** AI additions must preserve existing REST, Socket.IO, routing, authentication, matching, request, chat, lint, build, and test behaviour.
- **Business objective:** Add optional AI without destabilizing the working commuter platform.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** Existing backend suite remains 130/130 passing or any changed expectation is explicitly reviewed; frontend lint/build remain passing; no material core latency regression; API contracts remain backward compatible.
- **Measurement methodology:** Run existing checks before/after AI changes plus core API smoke and isolated journey tests.
- **Required implementation controls:** Feature isolation, contract tests, CI gates, backward-compatible routes, no schema migration without approval.
- **Expected failure behaviour:** AI feature can be disabled without removing core routes or dashboard functions.
- **Dependencies:** Current uncommitted baseline must first be established.
- **Acceptance criteria:** `NFR-013-AT1` through `AT4` compare pre/post results and feature-disabled operation.
- **Proposed test strategy:** Full regression suite, API contract, build/lint, and feature-flag-off tests.
- **Implementation phase:** 15.4 baseline; every later AI step.
- **Current implementation status:** PLANNED.

### NFR-014 — Testability and evaluation

- **Requirement description:** AI behaviour must be testable with deterministic fakes, golden datasets, security cases, and repeatable evaluation reports.
- **Business objective:** Prevent subjective acceptance and detect quality regressions.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** At least 60-query evaluation set; deterministic tool/citation/security suites; repeatable seed/config; release report includes quality, latency, cost, and failure metrics.
- **Measurement methodology:** See `PHASE15_STEP15_3_AI_QUALITY_EVALUATION_STANDARDS.md`.
- **Required implementation controls:** Fake provider/vector store, fixture data, versioned prompts/datasets, isolated DB, no production credentials.
- **Expected failure behaviour:** Failed evaluation blocks release or records explicit approved exception.
- **Dependencies:** Existing Node test runner; future AI harness; Git baseline.
- **Acceptance criteria:** `NFR-014-AT1` through `AT4` reproduce the dataset and identify regressions.
- **Proposed test strategy:** Unit, contract, integration, adversarial, load, and human review sampling.
- **Implementation phase:** 15.4 harness; ongoing.
- **Current implementation status:** PLANNED.

### NFR-015 — Knowledge-base data integrity

- **Requirement description:** Every indexed knowledge item must have provenance, verification status, version/checksum, complete metadata, compatible embedding/index data, and controlled lifecycle.
- **Business objective:** Prevent stale, duplicate, conflicting, or unauthorized Metro facts from reaching users.
- **Applicable AI feature:** RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** 100% indexed chunks have required metadata; 0 published chunks lack checksum/source/version/status; 100% index records match embedding dimension/model policy.
- **Measurement methodology:** Ingestion validation, metadata completeness queries, duplicate checks, checksum comparison, index consistency audit.
- **Required implementation controls:** Source allowlist, permission review, deduplication, version states, freshness rules, conflict workflow, atomic index publication.
- **Expected failure behaviour:** Quarantine invalid/outdated data and preserve last verified index.
- **Dependencies:** RAG requirements, source governance, vector store.
- **Acceptance criteria:** `NFR-015-AT1` through `AT5` verify metadata, duplicates, conflicts, freshness, and rollback.
- **Proposed test strategy:** Fixture documents with duplicates, missing metadata, conflicting dates, and corrupted embeddings.
- **Implementation phase:** 15.4 knowledge architecture; 15.5 pipeline.
- **Current implementation status:** PLANNED.

### NFR-016 — Recoverability

- **Requirement description:** Recover AI configuration, conversation metadata, knowledge versions, and indexes from failures without corrupting core data.
- **Business objective:** Resume AI service safely and restore the last verified knowledge state.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P1.
- **Proposed measurable target:** Define RPO/RTO before implementation; proposed initial RPO ≤24 hours for AI history/knowledge metadata and RTO ≤2 hours for AI service, while core app follows its own baseline.
- **Measurement methodology:** Backup/restore drill with isolated database and index snapshot; measure data loss, restore time, citation continuity, and feature-disabled fallback.
- **Required implementation controls:** Versioned documents, durable backups, index rebuild procedure, retry-safe ingestion, rollback, deletion-policy compatibility.
- **Expected failure behaviour:** Serve last verified knowledge or explicit unavailable state; never serve partially published index.
- **Dependencies:** MongoDB operations, chosen vector store, provider-independent source registry.
- **Acceptance criteria:** `NFR-016-AT1` through `AT3` meet approved RPO/RTO or document exception.
- **Proposed test strategy:** Restore drill, corruption simulation, partial deployment rollback.
- **Implementation phase:** 15.4 recovery design; 15.5 runbook.
- **Current implementation status:** PLANNED.

### NFR-017 — Provider portability

- **Requirement description:** Provider-specific code must be isolated so the Copilot/embedding/RAG services can change providers without changing business-tool contracts.
- **Business objective:** Reduce vendor lock-in, preserve negotiation options, and simplify outage fallback.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P1.
- **Proposed measurable target:** Provider adapter implements a stable internal contract; a fake provider passes all contract tests; at least one alternate adapter seam is documented, without selecting a provider in this step.
- **Measurement methodology:** Contract tests against fake and reference adapters; compare structured output/error taxonomy.
- **Required implementation controls:** Provider interfaces, normalized request/response/errors, model/version configuration, embedding dimension checks, no provider objects in controllers.
- **Expected failure behaviour:** Adapter returns normalized unavailable/rate-limit/invalid-output status.
- **Dependencies:** Functional contracts, security/privacy review, Step 15.4 provider comparison.
- **Acceptance criteria:** `NFR-017-AT1` through `AT3` prove adapter isolation and stable tool contracts.
- **Proposed test strategy:** Fake-provider contract suite and adapter mutation tests.
- **Implementation phase:** 15.4 architecture; 15.5 implementation.
- **Current implementation status:** PLANNED.

### NFR-018 — Version control and reproducibility

- **Requirement description:** AI prompts, tool contracts, evaluation datasets, source manifests, dependency versions, configuration schema, and release evidence must be versioned and reproducible.
- **Business objective:** Make quality changes attributable and rollback possible.
- **Applicable AI feature:** Copilot and RAG Assistant.
- **Priority:** P0.
- **Proposed measurable target:** A clean committed baseline exists before application changes; every AI evaluation records commit, prompt/tool/dataset versions, dependency lockfile state, and non-secret configuration; same fixture run is reproducible.
- **Measurement methodology:** Git baseline inspection, clean checkout/build/test, repeated evaluation comparison, checksum verification.
- **Required implementation controls:** CI, lockfiles, versioned docs/prompts/datasets, immutable source checksums, release manifest, secret exclusion.
- **Expected failure behaviour:** Block release if provenance is incomplete or working tree differs unexpectedly.
- **Dependencies:** Current repository has no commits and all files are untracked; see Engineering Baseline Readiness.
- **Acceptance criteria:** `NFR-018-AT1` through `AT4` verify baseline, reproducibility, secret exclusion, and release provenance.
- **Proposed test strategy:** Clean-checkout rehearsal after an approved baseline is created.
- **Implementation phase:** 15.4 baseline; every later step.
- **Current implementation status:** PLANNED.

## 3. Performance target feasibility

| Target | Assessment | Reason |
|---|---|---|
| Simple AI P95 ≤5s | Provisional; benchmark required | Provider/model/network latency is unknown |
| RAG P95 ≤10s | Provisional; benchmark required | Includes embedding, vector search, retrieval, generation, and citations |
| 20 simultaneous users | Feasible initial test target | Small enough for the current architecture; must measure resource saturation |
| Explicit timeout/cancellation | Required, not yet implemented | Current app has no AI deadline/cancellation layer |
| No material core regression | Required; baseline first | Existing core checks pass, but no AI load baseline exists |
| Retrieval P95 ≤500ms | Provisional | Vector platform and index are unselected |
| Embedding batch throughput | Benchmark required | Provider and document corpus are unselected |
| Frontend rendering | Benchmark required | Existing bundle is 572.53 kB minified and triggers a chunk warning |

## 4. Cost formula

Provider-independent estimated request cost:

```text
request_cost =
  (input_tokens / 1,000,000 * input_rate)
  + (output_tokens / 1,000,000 * output_rate)
  + (embedding_tokens / 1,000,000 * embedding_rate)
  + vector_storage_cost
  + database_read_write_cost
  + infrastructure_runtime_cost
```

Rates are intentionally unspecified until Step 15.4 provider review. Usage, cancellation, cache hits, retries, and failed requests must be recorded separately.

## 5. Non-functional requirements traceability matrix

| NFR ID | Category | Related functional requirements | Proposed metric | Measurement/test ID | Target | Phase | Priority | Status | Release-blocking condition |
|---|---|---|---|---|---|---|---|---|---|
| NFR-001 | Performance | COP-001,003,005,010; RAG-007–009 | P95/P99 latency, error rate | NFR-001-AT1–4 | Simple ≤5s; RAG ≤10s provisional | 15.4/15.5 | P0 | PLANNED | Timeout/latency budget fails without approved exception |
| NFR-002 | Scalability | COP-001,005; RAG-002,006,007 | Concurrency, queue, CPU/memory | NFR-002-AT1–3 | 20 users initial target | 15.4/15.5 | P0 | PLANNED | Unbounded queue or resource exhaustion |
| NFR-003 | Availability | All AI; core APIs | Core success during AI faults | NFR-003-AT1–4 | Core unaffected | 15.4/15.5 | P0 | PLANNED | AI failure breaks core app |
| NFR-004 | Reliability | COP-001,007,010; RAG-005,009,011 | Retry/deadline/duplicate rate | NFR-004-AT1–5 | ≤2 eligible retries; bounded deadline | 15.4/15.5 | P0 | PLANNED | Retry storm or misleading success |
| NFR-005 | Security | All | Authz pass rate/disclosures | NFR-005-AT1–6 | 0 unauthorized disclosures | 15.4/15.5 | P0 | PLANNED | Any secret/unauthorized disclosure |
| NFR-006 | Privacy | COP-007–009; RAG-009 | Allowlist/deletion isolation | NFR-006-AT1–5 | 100% scoped payloads | 15.4/15.5 | P0 | PLANNED | Cross-user data or unreviewed provider sharing |
| NFR-007 | Accuracy | COP-003–006; RAG-007–011 | Grounding/citation/abstention | NFR-007-AT1–5 | 100% cited factual RAG; no invented routes/profiles | 15.4/15.5 | P0 | PLANNED | Grounding or route-authority failure |
| NFR-008 | Transparency | COP-006,010; RAG-010,011 | Provenance/disclaimer coverage | NFR-008-AT1–3 | 100% required provenance | 15.5 | P1 | PLANNED | Unlabeled heuristic/unsupported claim |
| NFR-009 | Cost | COP-001,007,010; RAG-005–009 | Tokens, calls, budgets | NFR-009-AT1–4 | Configurable hard caps | 15.4/15.5 | P0 | PLANNED | Unbounded spend/resource use |
| NFR-010 | Maintainability | All | Module/contract review | NFR-010-AT1–3 | Provider/tool/retrieval isolation | 15.4/15.5 | P1 | PLANNED | AI coupled to core controllers |
| NFR-011 | Observability | All | Metric/log completeness | NFR-011-AT1–4 | Correlation and safe telemetry | 15.4/15.5 | P0 | PLANNED | Cannot detect outage/security/cost |
| NFR-012 | Usability | COP-001,002,010,011 | Accessibility/mobile review | NFR-012-AT1–4 | WCAG 2.2 AA review | 15.5 | P1 | PLANNED | Inaccessible/opaque failure UI |
| NFR-013 | Compatibility | All | Existing test/build/API delta | NFR-013-AT1–4 | Existing baseline preserved | 15.4+ | P0 | PLANNED | Core regression or feature cannot disable |
| NFR-014 | Testability | All | Dataset/repeatability/coverage | NFR-014-AT1–4 | ≥60-query evaluation | 15.4+ | P0 | PLANNED | No reproducible quality gate |
| NFR-015 | Data integrity | RAG-001–012 | Metadata/index consistency | NFR-015-AT1–5 | 100% required metadata | 15.4/15.5 | P0 | PLANNED | Unverified/stale/inconsistent published data |
| NFR-016 | Recoverability | COP-008; RAG-001,012 | RPO/RTO/restore | NFR-016-AT1–3 | Proposed RPO 24h/RTO 2h | 15.4/15.5 | P1 | PLANNED | No verified rollback/restore |
| NFR-017 | Portability | COP-001; RAG-005,009 | Adapter contract pass rate | NFR-017-AT1–3 | Stable provider-neutral contract | 15.4/15.5 | P1 | PLANNED | Provider lock-in blocks failover/test |
| NFR-018 | Reproducibility | All | Commit/checksum/repeatability | NFR-018-AT1–4 | Clean committed baseline | 15.4+ | P0 | PLANNED | Unattributable release or missing provenance |

## 6. Current limitations

- No AI provider, vector store, AI schema, conversation store, or AI metrics exist.
- The current repository has no Git commits; all files are untracked, so baseline reproducibility is not yet available.
- Existing tests and build results are useful baselines but are not AI performance or quality results.
- Existing Metro data is partial and not a live operational feed.
