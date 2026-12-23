# MetroSangam — Phase 15, Step 15.2
## Dependency Security Assessment

**Assessment date:** 12 December 2026  
**Method:** Non-mutating `npm audit --json` and `npm ls`; no install, upgrade, lockfile edit, or automatic fix was performed.

## 1. Security gate verdict

**CONDITIONALLY PASSED for requirements documentation; NOT PASSED for production AI implementation.**

The backend audit reports 6 vulnerabilities: 3 critical, 2 high, and 1 moderate. The frontend audit reports 1 low vulnerability. The backend findings affect database and WebSocket dependency trees and must be remediated or formally risk-accepted before production AI deployment. The security gate remains unresolved because this step does not authorize dependency changes.

## 2. Commands and evidence

```text
Backend:   npm audit --json
Frontend:  npm audit --json
Backend:   npm ls mongodb ws engine.io-client mongodb-memory-server mongodb-memory-server-core mongoose --all
Frontend:  npm ls minimatch --all
```

Verified direct versions include `mongoose@9.12.2`, `mongodb-memory-server@11.4.0`, `socket.io@4.8.4`, `socket.io-client@4.8.4`, and frontend `eslint@10.15.0`. Relevant transitive versions are listed below.

## 3. Findings

| Finding | Installed path/version | Severity | Directness / environment | Advisory and affected range | Exploitability in MetroSangam | Proposed remediation and risk |
|---|---|---|---|---|---|---|
| MongoDB SRV validation can redirect traffic outside expected domain | `mongoose@9.12.2` → `mongodb@7.8.0`; `mongodb-memory-server-core@11.4.0` → `mongodb@7.5.0` | Critical | Mongoose path is production; memory-server path is development/test | `GHSA-qmhq-mh7j-xr7c`; audit metadata reports MongoDB `>=3.3.3 <7.8.0` and flags the installed dependency nodes | npm audit flags these installed dependency paths. Risk depends on attacker influence over connection URI/DNS and deployment configuration; SRV URI handling must be treated as security-sensitive. Do not infer safety from a single package version while the audit path remains unresolved. | Upgrade Mongoose/MongoDB driver to a patched compatible version after compatibility testing; separately update memory-server tree. Potential breaking risk: driver/Mongoose major compatibility and connection behavior. **Blocking before production AI deployment.** |
| MongoDB timeout can expose other users' database replies | `mongoose@9.12.2` → `mongodb@7.8.0`; memory-server nested `mongodb@7.5.0` | High | Production Mongoose path is flagged; test path also flagged | `GHSA-77w5-j825-v4qm`; audit metadata reports MongoDB `>=7.0.0 <7.8.0` and flags the installed dependency nodes | Production database access is directly in scope. Exploitability depends on network/request timing and driver behavior; unauthorized response exposure is high impact. The audit finding remains unresolved pending a supported patched tree. | Move to a patched driver/Mongoose combination and run isolated auth/data-leak regression tests. Breaking risk: driver major upgrade and query behavior. **Blocking before production AI deployment.** |
| MongoDB OIDC environment confusion/allowed-host bypass | Same MongoDB paths | Moderate | Production and test trees | `GHSA-c5cf-gf4q-92vj`; MongoDB `>=6.7.0 <7.9.0` | Current repository does not show OIDC configuration, reducing immediate exploitability, but the vulnerable driver is in the production dependency tree and future AI infrastructure may add managed identity. | Upgrade driver; explicitly review OIDC/allowed-host settings before enabling cloud identity. **Remediation required before deployment; not a silent acceptance.** |
| `mongodb-memory-server` pulls vulnerable MongoDB driver | `mongodb-memory-server@11.4.0` → `mongodb-memory-server-core@11.4.0` → `mongodb@7.5.0` | Critical | Direct development dependency; tests use it | Audit range includes `6.3.3–10.4.3` and `11.3.0-beta.1–11.5.0`; audit reports fix available at `mongodb-memory-server@12.0.0` | It is not part of the intended production runtime, but it runs local/test binaries and can affect developer or CI environments. | Evaluate major upgrade to `mongodb-memory-server@12.0.0` in a separate approved dependency task; rerun all 130 tests and check Node/Mongo compatibility. **Blocking for a clean security gate; not a reason to alter this documentation step.** |
| `mongodb-memory-server-core` vulnerable transitive driver | `mongodb-memory-server-core@11.4.0` → `mongodb@7.5.0` | Critical | Development/test transitive dependency | Same MongoDB advisories above | Same test-environment exposure; malicious test fixture/network conditions could affect test processes. | Remediate through the parent memory-server upgrade; do not force a nested override without compatibility testing. **Remediation required before trusted CI.** |
| `mongoose` exposes affected MongoDB driver range | `mongoose@9.12.2` → `mongodb@7.8.0` | Moderate audit node; includes critical/high MongoDB advisories | Direct production dependency | Audit reports affected Mongoose range `8.5.0–9.12.3` and `fixAvailable: true` | Mongoose is the production data-access layer and therefore inherits the MongoDB driver risks above. | Upgrade to a patched Mongoose release compatible with the application, then run isolated auth/trip/request/chat tests. Possible breaking changes in Mongoose 10 or driver semantics. **Blocking until addressed or formally accepted.** |
| `engine.io-client` vulnerable through `ws` | `socket.io-client@4.8.4` → `engine.io-client@6.6.8` → `ws@8.21.3` | High | Declared dependency in backend package; client-side/runtime tree | `engine.io-client` advisory via `ws`; affected engine.io range includes `6.0.0–6.6.8`; audit says fix available | Backend source does not use Socket.IO client, but it is installed; frontend browsers also use the client dependency. The WebSocket automatic-pong memory exhaustion risk is relevant to exposed clients and any server-side client usage. | Upgrade Socket.IO client/engine.io tree to a patched compatible version, verify Socket.IO protocol compatibility, and remove unused backend client dependency in a separate approved task if appropriate. **Remediation required before deployment.** |
| `ws` automatic-pong memory exhaustion | Backend nested `ws@8.21.3` under engine.io-client; server tree has `ws@8.23.1` | High | Transitive; affected nested client copy is the issue | `GHSA-37g9-w4hg-h9qr`; `ws >=8.0.0 <8.23.0` | The server's Socket.IO tree resolves `ws@8.23.1`, outside the reported range; the client tree resolves vulnerable `8.21.3`. Exposure depends on where the vulnerable client participates in untrusted WebSocket traffic. | Ensure every resolved `ws` copy is patched through supported parent versions and verify with `npm ls`/audit. Avoid an untested override. **Remediation required before deployment.** |
| Frontend `minimatch` cache-key proto bypass | `eslint@10.15.0` → `minimatch@11.0.9` | Low | Transitive development dependency; not bundled into production frontend | `GHSA-3924-r96c-gp9w`; `minimatch >=11.0.6 <=11.0.9` | Likely low direct production exposure because it is in ESLint tooling and not shipped to browsers. It can affect CI/developer lint processes if attacker-controlled patterns reach the matcher. | Upgrade ESLint/transitive tree when compatible; rerun lint. **Eligible for time-bounded documented risk acceptance for a non-production toolchain, but should still be remediated before CI trust is treated as clean.** |

## 4. Categorization

### Blocking before AI implementation/deployment

- MongoDB driver SRV validation finding (`GHSA-qmhq-mh7j-xr7c`).
- MongoDB timeout/data-reply exposure (`GHSA-77w5-j825-v4qm`).
- The critical `mongodb-memory-server`/core path before establishing trusted CI.
- Mongoose/MongoDB production tree until patched compatibility is verified.

AI implementation should not be deployed with a production database driver that remains in a critical/high affected range. Requirements design may proceed because it does not add runtime exposure.

### Remediation required before deployment

- MongoDB OIDC environment confusion finding (`GHSA-c5cf-gf4q-92vj`).
- `engine.io-client`/nested `ws` high findings.
- Frontend `minimatch` low finding before declaring the CI/toolchain gate clean.

### Potentially risk-acceptable only with written owner approval

- Frontend `minimatch` may be accepted temporarily because it is a development-only transitive dependency and is not in the browser bundle, provided CI is protected, the acceptance has an expiry date, and remediation is tracked.
- No critical or high production database/WebSocket finding should be silently accepted. Any exception would require security-owner approval, compensating controls, exposure analysis, and an explicit expiry.

## 5. Required remediation plan

1. Create a separate approved dependency-maintenance change; do not use `npm audit fix --force`.
2. Select patched Mongoose/MongoDB and Socket.IO-compatible versions through release-note and compatibility review.
3. Evaluate the major `mongodb-memory-server@12.0.0` path for test compatibility.
4. Run the complete isolated backend suite, syntax checks, frontend lint/build, and fresh audits after changes.
5. Verify `npm ls` has no vulnerable duplicate `mongodb` or `ws` copies.
6. Confirm production connection configuration, SRV host policy, TLS, and identity/OIDC settings independently of this document task.
7. Record any temporary risk acceptance with owner, rationale, compensating controls, expiry, and tracking issue.

No package, lockfile, environment, or source change was made in Step 15.2.
