# MetroSangam — Phase 15, Step 15.3
## Engineering Baseline Readiness and Security Gates

**Assessment date:** 12 December 2026  
**Repository:** `C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam`  
**Branch:** `feature/generative-ai`

## 1. Previous-step verification

The following Step 15.1 and Step 15.2 documents were read and their reported state was checked against the available repository evidence:

- Step 15.1 inspection report.
- Step 15.2 functional requirements.
- Step 15.2 user stories/acceptance criteria.
- Step 15.2 requirements traceability matrix.
- Step 15.2 dependency security assessment.
- Step 15.2 acceptance report.

Verified baseline from the existing evidence:

- Backend: 130 tests passed, 0 failed.
- Backend: 29 source files passed syntax checks.
- Frontend lint passed.
- Frontend production build passed with 134 transformed modules.
- Backend audit: 6 vulnerabilities (3 critical, 2 high, 1 moderate).
- Frontend audit: 1 low vulnerability.
- COP requirements: 11; RAG requirements: 12; planned user scenarios: 30.
- No AI implementation or vector-search configuration exists.

The Step 15.3 inspection did not rerun the full test suite because no application code was changed; the prior results are recorded evidence, not new Step 15.3 test results.

## 2. Git baseline readiness findings

### Current state

- Repository root resolves to the Desktop MetroSangam path.
- Current branch: `feature/generative-ai`.
- `git rev-parse --verify HEAD` fails because no `HEAD` revision exists.
- `git ls-files` reports zero tracked files.
- `git status --short --untracked-files=all` reports the application, package manifests/lockfiles, existing docs, and workflow placeholders as untracked.
- `git diff --stat` is empty, but this is expected when files are untracked and does not prove preservation.
- No staged changes were reported.
- No reliable commit-based before/after diff can be made until an approved baseline commit exists.

### Ignore-rule review

`.gitignore` excludes:

- `node_modules/`.
- `.env` and `.env.*`, while allowing `.env.example`.
- `dist/`, `coverage/`, logs, temporary files, caches, and editor directories.

Read-only `git check-ignore -v` confirmed both `Backend/.env` and `Frontend/MetroSangam/.env` are ignored. Secret values were not printed. Package lockfiles and source files are not ignored, which is appropriate for reproducibility.

### Sensitive-file risk

The absence of tracked files means there is no committed-secret history to inspect. Before baseline creation, an owner must review the complete untracked file list for credentials, local database URIs, private exports, generated artifacts, and accidental large files. The presence of ignored `.env` files is expected, but the baseline procedure must verify that only examples are included.

### Pre-write application inventory

A non-mutating SHA-256 inventory was captured before Step 15.3 documentation writes for 97 relevant files under `Backend/src`, `Backend/test`, `Frontend/MetroSangam/src`, `Frontend/MetroSangam/public`, and the four package/environment example manifests. It excluded secrets, dependency directories, generated output, and authorized documentation deliverables.

```text
pre-write file count: 97
pre-write aggregate SHA-256:
AC50AE97EE97A5E62F5F66EF97CB67EDE37C831E27F6804533AF54D188744F25
```

The same inventory must be recomputed after documentation creation. Matching count and aggregate hash are evidence that application files were not changed; a mismatch requires file-level review.

### Why empty Git diff is insufficient

`git diff` compares tracked content against the index/working tree. When the repository has no commit and `git ls-files` is empty, application files are untracked and therefore absent from the diff. An empty diff cannot prove that untracked files remained unchanged. The inventory/checksum method above is the appropriate interim evidence, but it is not a substitute for a committed baseline.

## 3. Safe baseline establishment procedure

This procedure is proposed only; it was not executed:

1. Freeze application edits and record the current branch/path.
2. Review the full untracked inventory, excluding ignored dependencies and secrets.
3. Confirm `.env` files contain no tracked copies or generated secret exports; do not print values.
4. Review `package.json` and both lockfiles for intended reproducibility.
5. Capture the application inventory and aggregate checksums.
6. Obtain explicit owner approval for baseline creation.
7. Stage only reviewed repository files, never `.env`, credential files, generated build output, or dependencies.
8. Create the initial baseline commit on the requested branch or an owner-approved baseline branch.
9. Verify `git status`, `git ls-files`, and the commit tree.
10. Record commit SHA, Node/npm versions, lockfile hashes, and test/lint/build/audit evidence.
11. Only then begin approved application changes in a separate commit.

No `git add`, `git commit`, `git reset`, `git clean`, or destructive command was executed in Step 15.3.

## 4. Dependency security gate

### Current findings

| Package/path | Advisory | Severity | Context | Status |
|---|---|---:|---|---|
| MongoDB driver under Mongoose and memory-server | `GHSA-qmhq-mh7j-xr7c` | Critical | Production Mongoose path plus development test path | OPEN; patch compatibility review required |
| MongoDB driver timeout/data reply | `GHSA-77w5-j825-v4qm` | High | Production Mongoose path plus test path | OPEN; deployment blocker |
| MongoDB OIDC environment confusion | `GHSA-c5cf-gf4q-92vj` | Moderate | Production/test driver trees | OPEN; review before managed identity |
| mongodb-memory-server/core driver tree | Same MongoDB advisories | Critical | Development/test | OPEN; trusted CI blocker until remediated or approved |
| engine.io-client through Socket.IO client | Via `ws` | High | Transitive client dependency | OPEN; verify all resolved copies |
| `ws@8.21.3` nested client copy | `GHSA-37g9-w4hg-h9qr` | High | Transitive client tree; server copy is `8.23.1` | OPEN; parent upgrade preferred |
| Frontend `minimatch@11.0.9` | `GHSA-3924-r96c-gp9w` | Low | ESLint development dependency | OPEN; possible time-bound risk acceptance only |

Relevant installed versions include `mongoose@9.12.2`, `mongodb@7.8.0` under Mongoose, `mongodb-memory-server@11.4.0` with nested `mongodb@7.5.0`, `engine.io-client@6.6.8`, nested `ws@8.21.3`, server `ws@8.23.1`, and frontend `minimatch@11.0.9`.

### Gate disposition

The security gate remains **OPEN**. No critical/high production database or WebSocket finding is silently accepted. The low frontend tooling finding may be considered for a time-bounded owner-approved risk acceptance only after confirming it is not shipped and CI is protected. Dependency remediation must be a separate approved change.

### Safe remediation order

1. Establish a Git baseline and a dependency-change branch/commit.
2. Review patched Mongoose/MongoDB and Socket.IO-compatible releases; do not use `npm audit fix --force`.
3. Evaluate the major `mongodb-memory-server@12.0.0` remediation path for test compatibility.
4. Update production MongoDB/Mongoose tree and test tree through supported parent packages.
5. Verify all resolved `mongodb`, `ws`, and engine.io copies with `npm ls` and `npm audit`.
6. Run the full 130-test backend suite, syntax checks, frontend lint/build, isolated auth/data-leak tests, and fresh audits.
7. Review SRV/TLS/OIDC host restrictions and database configuration independently.
8. Record any residual risk with owner, compensating controls, expiry, and remediation issue.

### Required regression tests after remediation

- Authentication, JWT, ownership, trip, matching, request, chat, receipts, and Socket.IO tests.
- MongoDB connection/SRV/TLS/OIDC configuration tests in an isolated environment.
- Cross-user data-isolation and malformed-query tests.
- Frontend lint/build and WebSocket compatibility checks.
- Dependency tree and audit verification.

## 5. AI engineering readiness gates

Before application implementation, the owner must approve:

- Provider and embedding privacy/retention terms.
- Tool and output contracts.
- Conversation retention/deletion design.
- Vector-store capability and index strategy.
- Source authenticity, permission, freshness, conflict, and rollback policy.
- Performance/load environment and 60-query evaluation dataset.
- Observability/redaction design.
- Dependency remediation or written risk disposition.

## 6. Preservation limitation

The pre-write checksum is strong evidence for the selected 97 relevant files, but it excludes secrets, dependencies, generated artifacts, and documentation deliverables by design. It does not prove that every byte in every ignored or excluded file is unchanged. No application write was requested or performed; the final checksum comparison is required after the four authorized documents are created.
