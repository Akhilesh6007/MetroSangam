# MetroSangam — Phase 15, Step 15.4 Acceptance Report

**Date:** 2026-12-12 (Asia/Calcutta)  
**Scope:** LLM, embedding, vector database, orchestration, cost, privacy and technology-selection research only.

## A. Scope and authorization

Documentation-only research was authorized. Exactly five Step 15.4 documents were created; no application implementation, dependency installation, provider configuration, account/billing action, live call, index, schema or deployment was performed.

## B. Repository and prior-phase verification

Correct repository: `C:\Users\Akhilesh Kumar\OneDrive\Desktop\MetroSangam`. Phase 15.1–15.3 documents were reviewed. Prior baseline remains: backend tests 130 passed/0 failed; 29 backend syntax checks passed; frontend lint/build passed; backend audit 6 findings (3 critical, 2 high, 1 moderate); frontend audit 1 low. Those checks were not rerun in this documentation step.

## C. LLM evaluation

## D. Embedding evaluation

## E. Vector database evaluation

## F. Orchestration decision

Gemini, Groq, OpenAI and local-model options were compared for lifecycle, generation, tools, structured outputs, streaming, limits, language suitability, quotas, pricing, privacy, Node integration, errors and lock-in. Embedding candidates include Gemini Embedding, OpenAI `text-embedding-3-small` and `BAAI/bge-m3`. Atlas Vector Search, Qdrant, pgvector and local alternatives were compared. Native SDK/custom adapter is preferred over LangChain.js initially. Evidence and unverified fields are in the companion docs.

## G. Cost

At 1,500 / 15,000 / 150,000 monthly requests with 2,000 input + 500 output tokens, the illustrative Gemini `gemini-2.5-flash` totals are $2.775 / $27.75 / $277.50 using official rates checked 2026-12-12. Embedding, vector and hosting costs are not calculated because corpus/deployment inputs are missing. No paid calls occurred.

## H. Privacy/security

No private commuter data was included. Keys remain backend-only; tools require authentication/authorization and are initially read-only; retrieved content is untrusted; terms/DPA, retention, residency and model-improvement settings require approval.

## I. Decision matrices

Separate provisional matrices cover LLM and vector infrastructure. Scores are 1–5 only where evidence or architecture fit supports them. Accuracy, Hindi/Hinglish quality, latency, retrieval quality, quotas and total cost remain unmeasured/unverified. Gates override scores.

## J. Recommended provisional stack

LLM: Gemini `gemini-2.5-flash`; OpenAI fallback after gates. Embeddings: Gemini Embedding after exact-ID verification, otherwise OpenAI `text-embedding-3-small`; `BAAI/bge-m3` alternative. Vector: Atlas Vector Search, Qdrant fallback. Orchestration: native SDK/custom adapter. Dev/prod configuration must remain separate and secret-free.

## K. Sources and verification

## L. Quality plan

Official URLs and verification date are recorded in the evaluation docs and ADR. Reuse the 60-query Step 15.3 dataset for routing/tool correctness, grounding, English/Hindi/Hinglish, citations, injection, unauthorized access, abstention and provider failures. Measure vector Recall@K/Precision@K separately. No runtime benchmark was run.

## M. Reproducibility and checksum

Prior Step 15.3 documented 97 application/package files and checksum `AC50AE97EE97A5E62F5F66EF97CB67EDE37C831E27F6804533AF54D188744F25`. This step recomputed the same scope before writes: 97 files, aggregate `DD09C29BBA8637249D09B91B55A0F2883EA9E49B10DB0F8826122D474BE7CDB5`. The identical inventory must be recomputed after these five docs. The repository has no committed baseline; an empty Git diff is not sufficient proof for untracked application files.

## N. Acceptance matrix

| Requirement | Result | Evidence |
|---|---|---|
| Five authorized documents only | PASS after file-count check | This report and four companion docs |
| Official URLs and verification dates | PASS | Source ledgers |
| No implementation/dependencies/configuration | PASS | Scope review and inventory |
| Provider/embedding/vector/orchestration comparison | PASS | Companion docs |
| Weighted matrices and gates | PASS | Companion docs |
| Cost scenarios | PASS with assumptions | Cost assessment |
| Privacy/security | PASS as assessment; approval open | Cost/privacy assessment |
| Runtime quality/latency/recall | NOT RUN | Explicitly deferred |
| Production readiness | NOT ACCEPTED | Gates remain open |

## O. Final status

**Documentation acceptance:** PASS, subject to post-write checksum matching.  
**Runtime/production acceptance:** NOT ACCEPTED and intentionally not attempted.  
**Open blockers:** provider terms/quotas, lifecycle, embedding dimensions, Atlas capability, quality/latency/retrieval measurements, dependency review, budget controls and implementation approval.

## P. Scope exclusions confirmed

No source code, tests, package manifest, lockfile, environment file, schema, database, provider account, index, SDK, secret, deployment or Git history was changed.

## Q. Runtime verification boundary

No live inference, embedding generation, vector search, latency measurement, quota test, language benchmark, tool-call benchmark or cost measurement was performed. The report must not be read as runtime acceptance.

## R. Security gates

Backend authentication and authorization must precede tools; initial tools are read-only; prompt injection and tenant-isolation tests are mandatory; provider keys and private data remain server-side.

## S. Maintainability gates

The future adapter must normalize provider errors, usage, cancellation, retries, structured responses, refusal and model metadata. Generation and embedding configuration remain independent.

## T. Documentation inventory

The five authorized deliverables are this acceptance report, the LLM evaluation, the embedding/vector evaluation, the cost/privacy assessment and the technology-selection ADR. No additional Step 15.4 document was created.

## U. Handoff

Step 15.4 is complete as a research/documentation package. The next authorized step should first resolve the listed gates and obtain explicit implementation approval; otherwise the provisional ADR remains informational.
