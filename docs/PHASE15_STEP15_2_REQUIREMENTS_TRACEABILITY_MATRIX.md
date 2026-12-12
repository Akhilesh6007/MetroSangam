# MetroSangam — Phase 15, Step 15.2
## Requirements Traceability Matrix

All AI requirements are **PLANNED**. Existing dependencies below are verified repository integration points, not implemented AI functionality.

| ID | Feature | Requirement description | Priority | Existing dependency | Planned phase | Acceptance tests | Current status |
|---|---|---|---|---|---|---|---|
| COP-001 | Copilot | Natural-language conversation | P0 | Auth middleware, Dashboard, shared API client | 15.3 | COP-001-AT1–AT4; US-001, US-018, US-019 | PLANNED |
| COP-002 | Copilot | English/Hindi/Hinglish support | P1 | Route normalization and aliases | 15.3 | COP-002-AT1–AT3; US-002–003, US-005 | PLANNED |
| COP-003 | Copilot | Deterministic journey planning | P0 | `metroRouteService.findMetroRoute` | 15.3 | COP-003-AT1–AT5; US-001, US-004–006, US-011 | PLANNED |
| COP-004 | Copilot | Station information retrieval | P1 | `getMetroStations`, facilities data, gate UI, future RAG | 15.4 | COP-004-AT1–AT4; US-003, US-020–023 | PLANNED |
| COP-005 | Copilot | Travel buddy discovery | P0 | `matchingController`, `matchingService`, Trip ownership | 15.3 | COP-005-AT1–AT5; US-007–008, US-015 | PLANNED |
| COP-006 | Copilot | Grounded match explanation | P1 | `evaluateTripMatch` output | 15.3 | COP-006-AT1–AT3; US-009–010 | PLANNED |
| COP-007 | Copilot | Multi-turn bounded context | P0 | JWT ownership; future Copilot store | 15.3 | COP-007-AT1–AT4; US-011, US-016 | PLANNED |
| COP-008 | Copilot | User-owned history and deletion | P0 | No existing AI model; Dashboard session | 15.3 | COP-008-AT1–AT4; US-016–017 | PLANNED |
| COP-009 | Copilot | Personalized journey assistance | P1 | `getMyTrips`, Trip ownership | 15.3 | COP-009-AT1–AT3; US-012, US-015 | PLANNED |
| COP-010 | Copilot | Structured response contract | P0 | Existing route/match JSON shapes; React UI | 15.3 | COP-010-AT1–AT3; US-013, US-018–019 | PLANNED |
| COP-011 | Copilot | Suggested questions | P2 | Proposed Copilot response UI | 15.3 | COP-011-AT1–AT3; US-014 | PLANNED |
| RAG-001 | RAG | Verified source management | P0 | Existing source URLs/check dates only | 15.4 | RAG-001-AT1–AT4; US-020, US-023–024 | PLANNED |
| RAG-002 | RAG | Document ingestion | P0 | None; future controlled job | 15.4 | RAG-002-AT1–AT4; US-026 | PLANNED |
| RAG-003 | RAG | Text extraction and cleaning | P0 | None; future parser | 15.4 | RAG-003-AT1–AT3; US-024, US-026 | PLANNED |
| RAG-004 | RAG | Document chunking | P0 | None; future chunker | 15.4 | RAG-004-AT1–AT3; US-027 | PLANNED |
| RAG-005 | RAG | Embedding generation | P0 | No provider/configuration | 15.4 | RAG-005-AT1–AT4; US-028 | PLANNED |
| RAG-006 | RAG | Vector storage/indexing | P0 | MongoDB present; vector capability unverified | 15.4 | RAG-006-AT1–AT4; US-025, US-028 | PLANNED |
| RAG-007 | RAG | Semantic similarity search | P0 | None; future vector service | 15.4 | RAG-007-AT1–AT4; US-021–022, US-025 | PLANNED |
| RAG-008 | RAG | Relevant context retrieval | P0 | None; future retrieval assembler | 15.4 | RAG-008-AT1–AT4; US-022, US-024, US-027 | PLANNED |
| RAG-009 | RAG | Grounded answer generation | P0 | Proposed provider adapter; COP-010 | 15.4 | RAG-009-AT1–AT4; US-020, US-024, US-030 | PLANNED |
| RAG-010 | RAG | Source citation generation | P0 | Existing static source URLs only | 15.4 | RAG-010-AT1–AT3; US-020, US-027, US-029 | PLANNED |
| RAG-011 | RAG | Insufficient-information handling | P0 | Existing unavailable/unknown UI semantics | 15.4 | RAG-011-AT1–AT4; US-021, US-023, US-025, US-030 | PLANNED |
| RAG-012 | RAG | Versioning and updates | P1 | Existing checked dates only | 15.4 | RAG-012-AT1–AT4; US-022–023, US-029 | PLANNED |

## Supporting traceability

| Cross-cutting control | Requirements | Evidence/status |
|---|---|---|
| JWT authentication and user ownership | COP-001, 005, 007–009; all user-facing RAG queries | Existing `isAuthenticated.js` and ownership predicates; AI enforcement PLANNED |
| Deterministic route authority | COP-003, 010 | `metroRouteService.js` verified; AI adapter PLANNED |
| Deterministic matching authority | COP-005–006 | `matchingService.js` and controller verified; AI adapter PLANNED |
| Read-only initial AI release | All COP tools and all RAG end-user paths | No AI tools exist; policy defined here |
| Source citations | COP-004, RAG-008–011 | Static URLs exist in some data; citation service PLANNED |
| Provider failure isolation | COP-001, 010; RAG-005–011 | No provider exists; failure behavior specified |
| Prompt-injection resistance | COP-001, RAG-003, 008–009 | Policy requirement; implementation PLANNED |
| Conversation deletion/isolation | COP-007–008 | No AI store exists; implementation PLANNED |
