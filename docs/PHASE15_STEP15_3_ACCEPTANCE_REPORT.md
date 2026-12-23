# MetroSangam — Phase 15, Step 15.3
## Acceptance Report

**Assessment date:** 12 December 2026  
**Repository:** `C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam`  
**Branch:** `feature/generative-ai`  
**Scope:** AI non-functional requirements, quality evaluation standards, Git baseline readiness, and security-gate documentation only

## A. Final verdict

**CONDITIONALLY PASSED.**

The four authorized Step 15.3 documents were created. The prior Step 15.1/15.2 evidence was read and the reported baseline was checked against current repository evidence. The repository remains unsuitable for unconditional AI implementation readiness because it has no Git commit baseline, all files are untracked, and the dependency security gate remains open with critical/high findings.

This is documentation acceptance, not application implementation acceptance.

## B. Previous-step dependency verification

- Step 15.1 and all five Step 15.2 documents were present and read.
- The prior baseline reports 130 backend tests passed, 29 syntax checks passed, frontend lint/build passed, 6 backend vulnerabilities, and 1 frontend low vulnerability.
- The current repository has no `HEAD`, zero tracked files, and branch `feature/generative-ai`.
- The application source contains no AI implementation, vector-search configuration, provider configuration, or AI schema.
- The prior audit findings remain the current security evidence; no dependency fix was performed.

## C. Non-functional requirements summary

NFR-001 through NFR-018 specify performance, concurrency, availability/isolation, reliability, security, privacy, grounding, transparency, cost, maintainability, observability, accessibility, regression prevention, testability, knowledge integrity, recoverability, provider portability, and reproducibility.

Each requirement includes the requested description, objective, feature, priority, measurable target, measurement method, controls, failure behaviour, dependencies, acceptance criteria, test strategy, phase, and status. Every new AI NFR is marked PLANNED.

## D. Performance and scalability targets

- Simple Copilot P95 ≤5 seconds: provisional, benchmark required.
- RAG response P95 ≤10 seconds: provisional, benchmark required.
- Initial concurrency target: 20 simultaneous users; feasible as an initial test target, not achieved.
- Retrieval P95 ≤500 ms and history P95 ≤300 ms: provisional, benchmark required.
- Deterministic tool P95 ≤1 second excluding provider time: provisional, benchmark required.
- Explicit deadlines, cancellation, bounded queues, per-user/global limits, provider quota management, backpressure, batch embeddings, and horizontal-stateless compatibility are required.
- No performance target is presented as measured or achieved.

## E. Reliability and service isolation requirements

The documents define bounded retries with jitter, retry eligibility, request deadlines, cancellation, normalized errors, provider/vector/embedding failure isolation, controlled user fallback, and core-feature preservation. AI-specific failures must not interrupt route planning, trips, matching, requests, chat, or public Metro endpoints when their own dependencies are healthy.

## F. AI evaluation and quality standards

- A 60-query evaluation dataset was created, covering journeys, stations, matching, rules, accessibility, context, ambiguity, security, and provider/vector/network failures.
- Metrics cover grounding, hallucinations, citation coverage/correctness, precision/recall@K, tool selection/arguments, context consistency, language quality, abstention, latency, cost, and failure rate.
- Release blockers include unauthorized disclosure, fabricated routes/fare/profiles/citations, route/matching disagreement with authoritative services, uncited factual RAG answers, loss of core functionality during AI outage, unresolved critical/high production dependency findings, and missing provenance metadata.
- Targets are proposed evaluation gates, not measured results.

## G. Security and privacy requirements

Requirements cover JWT and tool authorization, strict validation, prompt/indirect injection, sensitive-data minimization, read-only tools, output sanitization, rate/resource limits, secure redacted logging, provider-secret protection, user-owned history, deletion, retention, and dependency security.

The LLM must never receive unrestricted database access or execute arbitrary commands. Existing deterministic route and matching services remain authoritative.

## H. Cost and resource management

Requirements define configurable input/output/context/retrieval/tool-call limits, per-user and global budgets, quota monitoring, cancellation, duplicate suppression, embedding reuse, safe knowledge caching, and budget-exhaustion behaviour. A provider-independent formula separates inference, embeddings, database, vector storage, and infrastructure costs. No current provider pricing or free-tier claim was made.

## I. Knowledge-base quality standards

The standards require approved provenance, ingestion permission, document/version/checksum metadata, publication/retrieval dates, source freshness, deduplication, chunk quality, embedding compatibility, index consistency, re-indexing, conflict handling, outdated-source handling, and atomic rollback. Static Metro data is not treated as live fare, schedule, disruption, or real-time train information.

## J. Observability requirements

Every AI request must have a correlation ID and safe terminal status. Metrics must cover request count, success/failure, latency, token use, estimated cost, tool-call success, retrieval performance, provider rate limits, citation-validation failures, conversation-storage failures, and security events. Raw prompts, API keys, private messages, and unnecessary personal data must not be logged.

## K. Git baseline readiness findings

- Repository root and branch verified.
- `HEAD` does not exist; `git ls-files` reports zero tracked files.
- All repository content is untracked; `git diff` is empty because there is no tracked baseline.
- `.env` files are ignored; `.env.example` files are allowed.
- A pre-write SHA-256 inventory of 97 relevant non-secret application/package files was captured:

```text
AC50AE97EE97A5E62F5F66EF97CB67EDE37C831E27F6804533AF54D188744F25
```

- A safe, owner-approved baseline establishment procedure is documented. No staging, commit, reset, clean, or destructive Git operation was performed.
- The final post-write inventory is required to prove application preservation; empty `git diff` alone is insufficient.

## L. Dependency security gate status

**OPEN.** Current evidence remains:

- Backend: 6 findings — 3 critical, 2 high, 1 moderate.
- Frontend: 1 low finding.
- Critical/high MongoDB driver and MongoDB Memory Server paths require remediation or explicit approved disposition before production AI deployment.
- Nested `engine.io-client`/`ws` findings require parent-package review and verification of every resolved copy.
- Frontend `minimatch` is development-only and may be considered only for time-bounded documented acceptance.
- No `npm audit fix`, upgrade, install, package edit, or lockfile edit was performed.

## M. Non-functional requirements traceability summary

The first document contains an 18-row NFR traceability matrix mapping every NFR to related COP/RAG requirements, metrics, methodology/test IDs, target, phase, priority, status, and release-blocking condition. All NFRs are PLANNED.

## N. Documentation files created

1. [PHASE15_STEP15_3_AI_NON_FUNCTIONAL_REQUIREMENTS.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_3_AI_NON_FUNCTIONAL_REQUIREMENTS.md>)
2. [PHASE15_STEP15_3_AI_QUALITY_EVALUATION_STANDARDS.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_3_AI_QUALITY_EVALUATION_STANDARDS.md>)
3. [PHASE15_STEP15_3_ENGINEERING_BASELINE_READINESS.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_3_ENGINEERING_BASELINE_READINESS.md>)
4. [PHASE15_STEP15_3_ACCEPTANCE_REPORT.md](<C:/Users/Akhilesh Kumar/OneDrive/Desktop/MetroSangam/docs/PHASE15_STEP15_3_ACCEPTANCE_REPORT.md>)

## O. Complete changed-file summary

Created exactly the four authorized Step 15.3 documentation files above. No existing application file, package manifest, lockfile, environment file, database schema, vector index, provider configuration, or deployment file was modified.

## P. Existing application preservation evidence and limitations

- No application write command was executed.
- The pre-write inventory covered 97 relevant non-secret application/package files and produced the documented aggregate SHA-256.
- The repository has no commits or tracked files, so Git cannot provide a reliable content diff.
- Ignored secrets, dependencies, generated artifacts, and the authorized docs were excluded from the application inventory by design.
- Final post-write checksum comparison must be run after these four documents are created; if the aggregate differs, perform file-level review before acceptance.

## Q. Outstanding blockers and risks

1. No committed baseline or reliable tracked-file history.
2. Dependency security gate open with critical/high findings.
3. No AI provider/vector platform selected or benchmarked.
4. No conversation/knowledge schema or retention implementation.
5. Current Metro data is partial and not a live operational feed.
6. No AI latency, concurrency, accuracy, citation, cost, or recovery results exist.
7. Existing frontend API configuration inconsistencies remain from Step 15.1.

## R. Step 15.3 acceptance criteria verification

| Criterion | Result | Evidence |
|---|---|---|
| Verify Step 15.1/15.2 findings | PASS | Prior docs read; current Git/audit evidence checked |
| Define NFR-001 through NFR-018 | PASS | Non-functional requirements document |
| Define measurable performance/scalability targets | PASS | NFR-001/002 and feasibility table; targets explicitly provisional |
| Define reliability, isolation, retries, deadlines, fallback | PASS | NFR-003/004 and acceptance report Section E |
| Define accuracy/evaluation framework | PASS | 60-query dataset, metrics, rubric, release gates |
| Define security and privacy controls | PASS | NFR-005/006, quality standards, security gate |
| Define cost/resource requirements and formula | PASS | NFR-009 and acceptance report Section H |
| Define knowledge quality standards | PASS | NFR-015 and acceptance report Section I |
| Define observability requirements | PASS | NFR-011 and acceptance report Section J |
| Investigate Git baseline readiness | PASS | Engineering baseline document; no destructive Git actions |
| Summarize existing dependency security gate | PASS | Existing Step 15.2 assessment rechecked and summarized |
| Create NFR traceability matrix | PASS | 18-row matrix included in first document |
| Create exactly four authorized documents | PASS | Section N |
| Preserve application and avoid implementation | CONDITIONAL | No application writes; final checksum comparison remains a limitation because no tracked baseline exists |

## S. Readiness for Step 15.4

**Conditionally ready for Step 15.4 planning and provider/evaluation design; not ready for unconditional AI implementation or deployment.**

Step 15.4 should first resolve or explicitly disposition the dependency gate, establish a committed baseline, choose an isolated benchmark environment, confirm provider/vector/privacy constraints, and run the defined evaluation and performance harness design. Do not automatically proceed to Step 15.4.
