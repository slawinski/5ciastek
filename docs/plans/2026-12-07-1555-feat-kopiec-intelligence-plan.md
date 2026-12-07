---
title: "feat: Add Kopiec Intelligence decision review"
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Kopiec Intelligence: first decision review

## Goal Capsule

- **Objective:** A bakery owner can check an investment assumption, inspect the evidence and gaps, and record a testable next step.
- **Means:** Private reviewed claims beside a pinned deterministic scenario result (KTD1–3).
- **Authority:** The supplied Intelligence prompt defines scope; the companion Rules and Simulation prompt defines the computational boundary; SCN/ECO own results; AST owns the review. The owner makes decisions.
- **Stop:** Do not ship on an unresolved authorization, evidence integrity, or migration failure. The implementation runner verifies locally and returns to the caller for review and shipping.

---

## Product Contract

### Summary

Start the learning loop during Kopczyk. An owner enters a note or an authorized excerpt, reviews a claim, searches the reviewed evidence and checks it against a saved investment run. The review can record a hypothesis and how to measure it. It remains usable without an AI provider.

### Problem Frame

A scenario can calculate the consequences of assumptions without showing whether an assumption transfers from another bakery. An external example can suggest what to test without establishing local feasibility or demand.

### Requirements

- R1. Store a bounded source note or authorized text excerpt with title, optional HTTP(S) URL, locator, coverage, rights attestation, claim and applicability limits. URLs are references only. Repeated identical submission returns the existing record. No network acquisition in this increment.
- R2. An authenticated owner can approve or reject a pending claim with a reason and withdraw evidence from any state. Keep review history. A source excerpt is immutable; to correct content submit a new record and withdraw the old one. An identical retry of a withdrawn record cannot reactivate it. Only authorized, current approved evidence may appear as a citation. Render source text as text.
- R3. For an explicit decision topic or question, return relevant citations using deterministic lexical matches and abstain if none are found. Show the claim, locator, limits and competing evidence without declaring which is true. Do not equate retrieval with verification.
- R4. Accept an optional exact scenario revision/run pin. Read and verify the existing run identity using the owner-scoped scenario service and show the existing result, period/basis and qualifications; missing or unsupported results stay explicit. Findings may suggest what to check, never invent a value or treat planned outputs as observations.
- R5. Save a private draft decision review with the question, current citation IDs, optional exact run and a human-written hypothesis and measurement plan. On reopen recheck current rights and replace each withdrawn citation with only an unavailable marker. The owner's separate draft fields never auto-copy source text; prompt authors not to copy excerpts there. No write to operational modules.
- R6. Document initial placement under Kopczyk and the later learning loop against local outcomes. Do not convert an optional product capability into company milestone evidence.

### Acceptance Examples

- AE1. A manual oven-capacity excerpt is found after approval, with original locator and limitations. A rejected or withdrawn excerpt is not found; a decision saved before withdrawal shows the missing citation without exposing text. Another owner cannot reopen the decision or discover the excerpt.
- AE2. The independently supplied MVP-2 reference case evaluates a simple payback of 60 months. A review of a run with missing rent retains the gap and does not show a finite result. Saving the draft changes no scenario revision or run.

### Scope Boundaries

This is the manual, local foundation of Phase 1, not completion of Phase 1 as specified in the upload. Plain text/note capture may use pasted content; no binary/text upload pipeline, PDF extraction, public article fetching or outbound extraction provider. No operational recommendations execute automatically. Neither a lexical match nor a single reviewed source establishes truth, causal effect or compliance.

### Deferred to Follow-Up Work

- Complete Phase 1 with rights-aware text/PDF/public article acquisition and a configured real structured extraction provider. Verify a real provider call with permission, bounded costs and validation of returned source locations. No approved provider or disclosure policy for this slice.
- Phases 2–3: feeds, permitted transcripts/audio, multimodal coverage, scientific context, retrieval evaluation, and contradiction/source-refresh lifecycle. Bring companion evidence references over only after verifying IDs, rights and coverage.
- Phases 4–6: read-only adapters to independently verified rules/simulation, scenario proposals, measured local outcomes and calibration, then bounded proactive discovery. Keep synthetic cases out of actual business evidence.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One application-owned, owner-scoped feature collection.** Use bounded typed JSON for evidence and draft snapshots within the existing persistence and migrations. Use immutable source and draft payloads, and an append-only separate lifecycle event within the same collection, with one review and one withdrawal per source enforced by unique per-owner event keys. Withdrawal dominates any concurrent review so it cannot resurrect evidence. All lookups, uniqueness and retry readbacks are scoped to the authenticated owner. Deny direct generic API operations using the existing request-context authority pattern.
- KTD2. **Local extractive review.** Match normalized question tokens against approved claim/topic fields; show results and limits verbatim. Missing matches abstain. No executable external text, hidden synthesis or invented source locations. Rank with stable ties and bound result count; pagination before ranking must not hide valid candidates.
- KTD3. **Exact saved run.** Call `readRevision` then owner-scoped exact `scenario-runs` access with `parseRunBody`. Validate on both creation and reopen. Read only the investment metric and selected restrictions. Absence, mismatched pins and unsupported engine capabilities stay explicit and never fall back to the latest result.

### High-Level Technical Design

```mermaid
flowchart LR
  Capture[Manual capture] --> Pending[Pending claim]
  Pending --> Reviewed[Approved or rejected]
  Reviewed --> Withdrawn[Withdrawn]
  Reviewed --> Scoped[Owner-filtered approved claims]
  Withdrawn --> Excluded[Excluded from citations]
  Scoped --> Review[Decision review]
  Run[Exact SCN and ECO result] --> Review
  Review --> Draft[Private hypothesis and measurement draft]
  Draft --> Reopen[Recheck citations and run]
```

### Assumptions

- Existing authenticated administrator-owner boundary is the tenancy model. Do not add organization membership or reviewer delegation.
- Kick off with investment decisions, plus evidence-only review of a free-text question. A wider class of decisions needs its own deterministic source adapters.
- Work from clean `origin/main`; link Kopczyk in the published product portfolio. The existing unpublished company roadmap can receive a coordinated, separate local note without staging other work.

### Sources and Research

- User-supplied `kopiecos-intelligence-implementation-prompt.md` §§3–10, 12–16 and companion `kopiecos-evidence-based-implementation-prompt.md` §§2–3, 7–10. Neither upload is application evidence.
- `src/features/investment-scenarios/service.ts`: `readRevision`, `parseRunBody` and access-checked immutable storage. `loadWorkspaceAction` returns a recent run and is unsuitable for historical identity. `docs/verification/mvp-two.md` identifies independently checkable investment fixtures.
- `src/collections/quality-journal.ts` and `src/features/investment-scenarios/access.ts` show access control and application-issued context. Payload documentation confirms explicit `overrideAccess: false` and `migrate:create`; use local code for exact version behavior.

---

## Implementation Units

### U1. Private evidence and decision persistence

- **Goal:** Record bounded evidence, immutable decisions and status changes.
- **Requirements:** R1, R2, R5. **Dependencies:** none.
- **Files:** `src/features/kopiec-intelligence/{schema,access,service}.ts`, `src/collections/kopiec-intelligence.ts`, `src/payload.config.ts`, `src/migrations/`, `payload-types.ts`, `src/tests/kopiec-intelligence.integration.test.ts`.
- **Approach:** Implement KTD1 with stable content digest on capture and request retry protection on draft creation. Resolve cite IDs on the server. Keep source text out of audit event rows and logs.
- **Test scenarios:** Owner retries capture and gets same ref; another owner and generic API are denied; approve/reject/withdraw outcomes persist; concurrent review/withdraw cannot restore eligibility.
- **Verification:** Generated migration is additive; verify both clean migration and upgrade from the prior schema with existing scenario history. Document separately that a retention/purge and backup handling procedure is required before real-data release.

### U2. Citation search and pinned run review

- **Goal:** Assemble an inspectable review and show status without replacing SCN/ECO.
- **Requirements:** R2–R5. **Dependencies:** U1.
- **Files:** `src/features/kopiec-intelligence/{analysis,service}.ts`, `src/features/kopiec-intelligence/analysis.test.ts`, `src/tests/kopiec-intelligence.integration.test.ts`.
- **Approach:** Implement KTD2–3. New and reopened reviews resolve eligible citations from owner-scoped evidence. Drafts retain IDs but never duplicate source excerpts.
- **Test scenarios:** Normalize Polish terms; abstain without approved matches; pinned match survives a newer run; inaccessible or unrelated run is unavailable; a genuine missing-cost result is never substituted; saved references are disabled on withdrawal.
- **Verification:** Assertions cover projected numbers against genuine stored deterministic output and cover denial/withdrawal through persistence.

### U3. Polish application workflow and Kopczyk docs

- **Goal:** Make the review usable, discoverable and maintainable.
- **Requirements:** R1–R6. **Dependencies:** U1–U2.
- **Files:** `src/app/(app)/kopiec-intelligence/page.tsx`, `src/features/kopiec-intelligence/`, investment scenario view, `docs/{product-plan,index}.md`, `docs/{specs,projects}/owner-assistant.md`, `docs/architecture/kopiec-intelligence.md`.
- **Approach:** Connect server actions to the existing auth session. Give users a source inbox, reviewed search and a plain-language decision draft with a link from the saved scenario report. Document future tasks in AST with concrete checks.
- **Test scenarios:** Protected route, keyboard capture/review/search and save/reopen, withdrawal effects, mobile layout, and scoped run launch from the scenario view.
- **Verification:** Browser smoke using synthetic owner data and a real local database.

---

## Verification Contract

- Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run security`, then `npm run build` using `.node-version` and explicit disposable credentials/SQLite database. Run an authenticated browser test against the built app where available.
- Exercise create/approve/reject/withdraw, duplicate capture, exact run and missing-result paths, unauthorized owner/REST, historic citation withdrawal and operation isolation.

## Definition of Done

An owner can perform AE1–2 and reopen a draft. Docs distinguish executed evidence from deferred scope and gate real-data deployment under the existing assurance policy. No residual unsafe path or dead-end code remains in the diff.
