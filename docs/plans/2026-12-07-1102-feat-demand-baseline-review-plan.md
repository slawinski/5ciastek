---
title: Demand Baseline and Outcome Review - Plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-task-spec
execution: code
---

# Demand Baseline and Outcome Review - Plan

## Goal Capsule

- **Objective:** A planner can explain a daily quantity recommendation, record why they changed it, and compare both quantities with what was later observed.
- **Means:** Source-qualified median with an append-only recommendation history (KTD1, KTD3).
- **Authority:** [TASK-DEM-002](../projects/demand.md#task-dem-002) bounds delivery; the [DEM spec](../specs/demand.md) owns behavior and ECO owns economic definitions. This plan specifies the method and implementation, not task status or release approval.
- **Execution profile:** Bounded software increment on `feat/demand-baseline` at `e63ff6b`; synthetic proof first. The implementer supplies the evidence; the release owner decides real-data use. Stop at DEM comparison, before any production handoff.

---

## Product Contract

### Summary

Extend the protected demand workspace with a dated baseline, auditable corrections and same-day/SKU outcome comparison.

### Problem Frame

The hourly history can distinguish confirmed sales, stockout and gaps, but it does not yet support a daily planning decision or preserve what was proposed before the result became known. Partial sales and missing costs can otherwise look like demand and zero loss.

### Requirements

**Recommendation**

- R1. Select source-qualified comparable dates and show the daily median for the target SKU, with the included dates and an explicit no-basis result when history is inadequate. [DEM-REQ-002](../specs/demand.md#dem-req-002)
- R2. Show dated quantities, method, data date, empirical spread and limitations. Show batches and times only as an unconfirmed proposal, never as evidence of capacity. [DEM-REQ-006](../specs/demand.md#dem-req-006)

**Correction and outcome**

- R3. Let an authorized planner append a justified correction while preserving the original, every correction, the authenticated author and the time. Compare both original and selected correction with later observations. [DEM-REQ-008](../specs/demand.md#dem-req-008)
- R4. Show observed sales, stockout duration, waste pieces, waste value and contribution for the same scope; identify missing or partial observations and the economic basis. [DEM-REQ-010](../specs/demand.md#dem-req-010)

### Acceptance Examples

- AE1. Covers R1–R2. [DEM-AC-002](../specs/demand.md#dem-ac-002): three eligible Mondays with 10, 14 and 18 pieces show the three dates, median 14 and observed range 10–18. Excluding every date yields no basis, not zero.
- AE2. Covers R2. [DEM-AC-006](../specs/demand.md#dem-ac-006), proposal portion only: 30 pieces, observed range 24–36 and two 15-piece batches ready at 06:00 and 09:00 are explicitly unconfirmed. No scaling action.
- AE3. Covers R3–R4. [DEM-AC-007](../specs/demand.md#dem-ac-007): 30 → 34 with reason “lokalne wydarzenie” preserves author, time and original. Later the same scope shows 31 sold, 3 waste and 0 **observed** stockout minutes, with sourced ECO figures or an explicit missing basis. A user without correction rights cannot change history.

### Scope Boundaries

- No approval, capacity confirmation, recipe scaling, PLN handoff, workforce or confirmed B2B writes. Scaling and draft handoff belong to [TASK-DEM-003](../projects/demand.md#task-dem-003).
- No model selection, ML, empirical accuracy claim, inferred lost sales, or rolling evaluation; see [TASK-DEM-004](../projects/demand.md#task-dem-004). No live POS/CSV ingestion or new ECO engine.
- No raw-file archive, outcomes ledger or background jobs. Reopening past recommendations is durable; the evaluator reselects an observed source when needed. A requirement to retain signed evaluation receipts would change that boundary.

---

## Planning Contract

### Assumptions

- The bounded demonstration uses the existing administrator role as the authorized planner. Do not introduce a role matrix. The source is selected manually, not independently authenticated by this feature.
- The following method choices apply to this increment only. A 31-day window and a three-date floor demonstrate the flow; neither qualifies actual data or guarantees forecast quality. Full civil-day coverage is conservative: v1 cannot certify that an absent hour was a closed hour.

### Key Technical Decisions

- KTD1. **Qualify dates before taking the median (R1–R2).** Use one valid `dem-hourly/v1` revision, exact location, zone and SKU, and the existing inclusive 1–31 civil-day history window ending before the target. For a prospective saved proposal, the server must receive the source and freeze the run before local target-day start; no client-supplied as-of or backdating. Match the target's local weekday and expected day length. Require every expected hour to be `uncensored`. Have the planner explicitly select comparable dates, with a condition/promotion/event/season basis and evidence reference for each included date against the target; reject known material mismatches and do not count dates with unknown comparability on a material condition. Only use feature evidence with a value, source and `firstKnownAt` no later than the run cutoff. Show unassessed or missing features as limitations, not as matched values. The hourly format has no availability timestamp for sales rows: the server receipt establishes when this app saw the file, not when the producer first knew its values. Show candidate/excluded dates with reasons and eligible daily totals. Require at least three included dates. Use the middle daily total or midpoint of the two middle totals; show the exact median and use the ceiling for a whole-piece recommendation, disclosed separately. Show min–max of included daily sales with sample count, never a confidence interval, prediction interval or guaranteed bound. An observed zero or a flat range is valid with sufficient coverage and still carries the limitations. Median limits the influence of single extreme days; averaging or inventing a confidence level does not fix a small sample.
- KTD2. **Capture proposed batches as explicit planning inputs (R2–R3).** The planner can enter positive whole-piece batches summing to the displayed quantity and proposed bake or ready times on the target local date, labeled by time type. Validate actual offsets for ambiguous/nonexistent local times. No supplied batches/times means “Nie podano propozycji partii i godzin”, not generated hours. Zero means no batches; no basis has no numeric proposal to correct. A quantity change must supply a new matching split or leave the correction's batch proposal unspecified; never present the old split as current.
- KTD3. **Persist the decision, not the import (R1–R3).** Browser-only history cannot support reopen/recovery, and saving only the correction cannot prove the original. Add one DEM-owned append-only collection with versioned baseline and correction bodies under a stable recommendation key and monotonic revision. Save a qualified original explicitly. Submit only then the bounded source file and planning inputs to an authenticated action; revalidate with the existing parser and recompute server-side rather than trusting client totals. Freeze target and history scope, server cutoff, method version, declared source ID/version and file digest, date qualification and supporting references, included daily totals and their contributing record IDs, exact median/range, derived quantity, and proposed batches/times. Do not store raw rows, full feature payloads or file contents. A correction stores original and predecessor references, changed quantity, optional replacement split, bounded trimmed nonblank reason, authenticated actor ID and server timestamp. A correction at or after local target-day start remains visible but is labeled retrospective, not a prospective decision. Show pinned original and revisions on reopen. A changed source requires an explicit new dated baseline linked to the prior baseline if recalculated from one; reject reuse of that baseline's declared source revision with a different digest. No in-place update or delete.
- KTD4. **Follow the durable write boundary already in use (R3).** `src/features/workforce/service.ts` shows transaction, expected revision and replay; `src/features/b2b-orders/access.ts` and `src/collections/b2b-orders.ts` show actor-bound local append authority and immutable hooks. Use a fresh session on each protected read/write, deny direct collection CRUD and allow server reads only in an authorized request context with access enforced. Stamp actor/time server-side and require request-scoped local append authority in hooks as well as access rules. In one transaction check target and expected head, append, and return success only after confirmed commit. Uniqueness on recommendation/revision and actor/request key plus a canonical command fingerprint make same-command retries return the original receipt and changed or stale commands fail without append. If commit certainty is lost, tell the user to reopen or retry with the same key. An additive migration and restored readback are sufficient; no backfill or alternative datastore is needed.
- KTD5. **Compare observations, not reconstructed demand (R3–R4).** After the target civil day closes, authorize processing and apply the existing parser and one-day projection to a separately selected later observation file for the same source producer, location, SKU and zone. Show observed revision, target date, read time, and independent known/expected coverage per metric. No rows or unknown stockout never becomes zero. For positive stockout or incomplete sales/stockout coverage, show observed values and censoring/gaps but no forecast-error score or inferred lost units. Keep outcomes local; pinned originals/corrections are read-only inputs. Accept only explicitly supplied same-scope ECO results, separately for waste valuation and contribution, with PLN amount, source/version and basis; label reported versus scenario/assumption and show missing or mismatched basis per metric. Contribution is net revenue on the disclosed basis less named variable costs including applicable waste costs, not gross margin, profit or cash. Do not add waste twice, invent lost-sale cost, or derive economics from pieces/minutes alone. See [ECO-REQ-006](../specs/economics-investment.md#eco-req-006) and [ECO-REQ-011](../specs/economics-investment.md#eco-req-011).

### High-Level Technical Design

```mermaid
flowchart TB
  File[Selected hourly source] --> Qual{Scope and day qualification}
  Qual -->|Inadequate| None[No basis with exclusions]
  Qual -->|Adequate| Preview[Median and unconfirmed proposal]
  Preview --> Save{Explicit save and server recomputation}
  Save -->|Denied or invalid| Reject[No append]
  Save -->|Committed| Original[Immutable original]
  Original --> Edit{Authorized correction with reason}
  Edit -->|Invalid or stale| Reject
  Edit -->|Committed| Revision[Append correction]
  Original --> Compare[Read-only comparison]
  Revision --> Compare
  Later[Later same-scope observed file and optional ECO results] --> Compare
```

The overlay reads one pinned baseline and zero or one selected correction. It does not update either record. The existing hourly audit continues to authorize without receiving a file and still clears on reload. Only the new explicit save transmits history data; warn before sending it and omit file contents, source evidence and reasons from logs. This follows the boundary observable in `src/features/demand-history/processing.actions.ts`, `schema.ts`, `series.ts` and `docs/verification/demand-history.md`.

---

## Implementation Units

### U1. Qualify daily history and build the proposal

- **Goal:** Produce one reproducible baseline view model from validated hourly evidence.
- **Requirements:** R1–R2. **Dependencies:** Post-#64 `TASK-DEM-001` code and `docs/formats/dem-hourly-v1.md`.
- **Files:** Add `src/features/demand-history/baseline.ts`, `src/features/demand-history/baseline.test.ts`; reuse `src/features/demand-history/schema.ts` and `src/features/demand-history/series.ts`.
- **Approach:** Wrap the civil-time projection with a pure daily qualification and proposal calculation per KTD1–KTD2. Return an explicit no-basis result distinct from invalid source/selection.
- **Patterns to follow:** `buildHourlySeries` for observed/expected coverage and offset ordering; `series.test.ts` for repeated/absent local hours.
- **Test scenarios:**
  - Covers AE1. Reorder the same 10/14/18 observations without changing dates or outputs. Excluding all dates returns no basis.
  - Exclude a day with a missing hour, positive stockout, unknown material conditions, future-only feature evidence, wrong weekday or mismatched DST day length. Two remaining dates cannot qualify; three complete zero-sales dates can.
  - Four eligible totals 9/10/11/20 show exact median 10.5, 11 proposed pieces and empirical span 9–20.
  - Covers AE2. Accept two dated 15-piece proposals for 30; reject mismatched totals and nonexistent local times; preserve no supplied schedule and zero distinctly.
- **Verification:** Pure tests establish deterministic selection, evidence and output without a database.

### U2. Persist and reopen original and correction history

- **Goal:** Protect an original and its append-only corrections across reload, restart and restore.
- **Requirements:** R1–R3. **Dependencies:** U1.
- **Files:** Add `src/collections/demand-recommendations.ts`, `src/features/demand-history/recommendation.actions.ts`, `src/features/demand-history/recommendation.service.ts`, `src/features/demand-history/recommendation.actions.test.ts`, `src/tests/demand-recommendations.integration.test.ts`; update `src/payload.config.ts`, `payload-types.ts`, `src/migrations/index.ts` and add a timestamped TS/JSON migration pair under `src/migrations/`.
- **Approach:** Implement KTD3–KTD4. Use a file form submission with the existing 1 MiB source cap and bounded planning fields, not a wider global action limit. After session and request validation, resolve an identical committed retry before applying first-write time or head checks. Compute new baselines from server-validated source bytes and typed selection. Expose a minimal authenticated list/detail projection and check record ownership by recommendation key on pinned reads. Keep transaction and immutable hooks feature-local.
- **Patterns to follow:** Workforce durable revision service, B2B collection and access patterns, `src/tests/b2b-orders-recovery.integration.test.ts` for restored pinned readback.
- **Test scenarios:**
  - Covers AE3. Save 30, correct to 34 with reason and reopen original and correction with server actor/time. A second correction preserves both earlier revisions. A post-start correction is visibly retrospective.
  - Recalculate explicitly from a new source revision and reopen the unchanged prior snapshot. Reject a changed digest under the same source revision on recalculation and reject a save after target start.
  - Reject total spoofing, missing reason, wrong parent, stale head, missing/revoked session and non-administrator action. Direct collection writes and mutation/deletion of history are denied.
  - Same request retry, including after the target starts, returns the committed receipt. Changed payload under that key conflicts, and competing appends yield only one next revision. Failed transaction yields no partial record. Reopen from an independently restored disposable database.
- **Verification:** Action tests and migrated database proof distinguish UI success, committed persistence and recovery.

### U3. Expose the complete planner flow and later comparison

- **Goal:** Make the recommendation, history and observed comparison usable inside the existing protected workspace.
- **Requirements:** R1–R4. **Dependencies:** U1, U2.
- **Files:** Extend `src/app/(app)/demand-history/page.tsx`, `src/features/demand-history/components/DemandHistoryWorkspace.tsx` and its CSS module; add `src/features/demand-history/components/DemandBaselinePanel.tsx`, `src/features/demand-history/components/DemandBaselinePanel.test.tsx`, `src/features/demand-history/outcomes.ts`, `src/features/demand-history/outcomes.test.ts`; extend `scripts/demand-history-smoke.ts` and add `docs/verification/demand-baseline.md` for actual evidence when implemented.
- **Approach:** Add the Polish-language proposal, explicit save, pinned reopen and correction controls without changing the existing audit mode. Use the selected saved scope for KTD5, separate pending/invalid/empty/partial/observed states, and clear stale asynchronous results after a file or selection change. Compare the original and selected correction against one observed snapshot without assigning counterfactual outcomes to either quantity.
- **Patterns to follow:** Existing demand workspace upload/authorization and stale-result handling; `src/app/(app)/workforce/[scheduleKey]/page.tsx` for authenticated pinned views; `docs/design-system.md` for accessible controls.
- **Test scenarios:**
  - Covers AE1 and AE2. From selected history show dates, range, omissions and explicitly unconfirmed 06:00/09:00 proposals. No basis does not enable correction or save.
  - Covers AE3. Reopen 30 and 34 after reload, load the later file, show 31/3/0; missing ECO leaves operational evidence intact and amounts unknown. Provide sourced waste/contribution values and show their separate bases without relabeling contribution as profit.
  - Reject observation scope mismatch; distinguish pending day, no matching rows, partial observations, known zero and confirmed positive stockout. A read or comparison error does not alter history. Revoke a session after page load and confirm writes fail closed.
  - Verify keyboard/focus, small viewport, distinct status announcements and no approval, scaling or publishing controls. The legacy hourly authorization still submits no file.
- **Verification:** Component and built-browser evidence show the full flow; the protected HTTP smoke exercises real session/read/write boundaries on synthetic data.

---

## Verification Contract

- At implementation time use the manifest's `npm run test`, `npm run test:integration`, `npm run lint`, `npm run typecheck`, `npm run build` and `npm run test:demand:production` with disposable targets; apply repository security and release checks. Keep smoke/restore evidence distinct from browser and unit evidence.
- Demonstrate AE1–AE3 end to end using wholly synthetic complete-day inputs. The existing `docs/examples/dem-hourly-v1.json` is intentionally partial and is a rejection/coverage example, not adequate median history.
- Record SHA, environment, source classification, role/restore and accessibility evidence, omissions and owner in the [common evidence contract](../projects/README.md#common-evidence) format. Real-data release still needs source qualification, privacy/access and release controls under [TASK-ASS-005](../projects/engineering-assurance.md#task-ass-005), [TASK-ASS-006](../projects/engineering-assurance.md#task-ass-006) and [DEM-REQ-005](../specs/demand.md#dem-req-005). Synthetic proof does not qualify the method on real data.

---

## Definition of Done

- U1–U3 meet their verification criteria. The original, corrections and source basis can be reopened after restore, and a later same-scope comparison preserves unknowns and economic limits.
- Existing hourly audit behavior and neighboring workflows remain unchanged. No abandoned implementation paths, unrequested integrations or raw uploads retained at rest.
