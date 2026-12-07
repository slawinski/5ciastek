---
title: Synthetic Device Journal - Plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Synthetic Device Journal - Plan

## Goal Capsule

- **Objective:** An operator can demonstrate what happened to one device, what evidence is missing, and what a person did in response.
- **Means:** A guarded fixture workspace with an append-only demonstration journal (KTD1, KTD4).
- **Authority:** [TASK-QLT-001](../projects/quality-monitoring.md#task-qlt-001) owns the delivery slice. The [QLT spec](../specs/quality-monitoring.md) and [engineering assurance](../engineering-assurance.md#kontrole-zależne-od-funkcji) own behavior and release conditions. This plan covers only the requested synthetic increment.
- **Execution profile:** Baseline `40095dc`, `feat/quality-device-journal`. Implement and verify U1–U4 on owned disposable data only. The caller owns any later shipping decision.
- **Stop conditions:** Do not widen R8 to make a demonstration work. Stop before touching a shared or real-data target, integrating a live source, or making a food-safety claim. Leave the unrelated OPT plan alone.

---

## Product Contract

### Summary

Build a Polish-language journal for one fictional device. Demonstrate sourced readings, distinct alarm and fault states, and authorized maintenance and corrective-action recording with batch traceability where known.

### Problem Frame

A final reading alone cannot tell an operator whether monitoring stopped, a reading was untrustworthy, or anybody acted. The task has a testable journal contract but no qualified device, plant procedure, or real failure-trial evidence. Demonstrating the workflow must not imply any of those prerequisites have been met.

### Actors

- A1. A synthetic operator records maintenance, acknowledges alarms and records corrective actions for the fictional device.
- A2. A synthetic read-only reviewer inspects the same evidence without write or approval powers.
- A3. The built-in fixture supplies the demonstration device, readings, reported faults and traceability references. It does not represent live monitoring.

### Requirements

**Readings and alarms**

- R1. Show device and source, zoned occurrence time, °C, reading quality and versioned procedure/scope provenance. Missing mapping is visible, never an approved control. QLT-REQ-001 / QLT-AC-001.
- R2. Distinguish out-of-fixture-range, sensor failure, connection loss and invalid measurement/calibration. Each alarm identifies device, time, reason and handling status. Missing or invalid input cannot inherit the last good reading’s status. QLT-REQ-002 / QLT-AC-002.
- R3. Count a repeated identical source measurement once. Retain the original and provenance of any correction, and distinguish a manual reading from a sensor reading. QLT-REQ-008 / QLT-AC-006 and QLT lifecycle invariants.

**Human actions and traceability**

- R4. Authorized operators record inspection, cleaning, repair and breakdown with a responsible person and time. Retain history and expose missing evidence or confirmation. QLT-REQ-003 / QLT-AC-003.
- R5. Record corrective action against an alarm or fault with responsible person, time, result and evidence or an explicit evidence gap. Acknowledgment records receipt only. Recording an action does not by itself clear the underlying fault or approve a product. QLT-REQ-004 / QLT-AC-003.
- R6. Link temperature, a supplied synthetic bake observation and related action to explicit batch/product references where present. Show `Brak identyfikowalności` for absent or unresolved links rather than guessing. QLT-REQ-005 / QLT-AC-004 (batch portion only).
- R7. Enforce operator write permissions and derive the recorder from trusted authority. Denial or an unconfirmed save is not success. No actor in this increment can approve a food-safety decision. QLT-REQ-008 / in-scope QLT-AC-006 plus R8.

**Demonstration boundary**

- R8. Use one clearly labeled synthetic device and only synthetic evidence. No real device thresholds, ingest, device control, recipients, food-safety decisions, CV/AI/CAPP or HACCP certification. The demonstration does not satisfy an actual-device or real-data gate.

### Key Flows

- F1. A1 or A2 opens the journal and steps through A3’s fixture to distinguish current reading quality from historical readings and see whether an alarm is acknowledged or has a linked action. Covers R1–R3, R5, R6, R8.
- F2. A1 selects the alarm or fault, acknowledges receipt, then records an action separately. On a confirmed write the journal shows the new record; on an unconfirmed outcome it retains the pending input and offers explicit retry. Covers R4, R5, R7.

### Acceptance Examples

- AE1. Covers R1–R3. The QLT examples are fixture inputs only: fictional `R1`/`S1` has a `4°C` reading at `08:00` and synthetic `P v2`. A `9°C` reading is outside the example `2–6°C` range. Network, sensor and calibration failures each have their own explanation. Under any of those failures `4°C` is historical only. An identical delivery contributes one reading.
- AE2. Covers R4, R5, R7. Acknowledging `A1` at `08:05` does not add an action. Cleaning at `09:00`, repair at `10:00` and a later corrective-action result are individually visible. An absent repair proof remains absent; a failed action save does not report success.
- AE3. Covers R6. `P1/SKU A` links only explicitly matched records, including the fixture bake observation. An unlinked reading remains unlinked even when `P1` is the latest known batch.

### Scope Boundaries

- R8 governs all screens, commands and evidence. The workspace is not an ingestion API, notification service or safety console. No free-text notes, uploads, exports or profile editor: the supplied cases exercise the workflow without admitting real data or creating a public interchange contract.
- Do not connect real REC, EVT, FER, AST, PLN or OPT data. The REC/EVT inputs are identity and provenance contracts, not prerequisites to build their schemas. [DEC-002](../decisions.md#dec-002) stays open and does not govern this isolated demonstration journal.

#### Deferred to Follow-Up Work

- A hardware trial needs the risk-selected device, actual source, approved facility procedure/version, ranges and reaction time, recipient, calibration validity, manual fallback/closure rules and approval authority. Real use additionally needs [TASK-ASS-008](../projects/engineering-assurance.md#task-ass-008), applicable legal and traceability review, and [QLT-REQ-007](../specs/quality-monitoring.md#qlt-req-007) outage, bad reading, calibration and manual-trial evidence. Its detection-time, loss and documentation-completeness reporting is not delivered here.
- [TASK-QLT-002](../projects/quality-monitoring.md#task-qlt-002) owns the actual procedure-linked report/review and explicit human decision (QLT-REQ-006/007; QLT-AC-004 review and AC-005). Vision is a separate, optional [TASK-QLT-003](../projects/quality-monitoring.md#task-qlt-003) with its own gates.

---

## Planning Contract

### Assumptions

- Unconfirmed demo defaults: one direct workspace at `/quality-journal`, fixed fixture steps instead of an advancing live clock, and disposable persistence so reload and response-loss behavior can be demonstrated. Named demo roles are test grants, not plant roles.
- Treat a bake observation as a fixed, human-sourced fixture record. No new bake-entry form is needed to show the R6 linkage.

### Key Technical Decisions

- KTD1. **Place the workspace behind a disposable-target and session guard.** Follow `src/features/owner-dashboard/access.ts`: confirm a canonical, owned local temporary database target, check the initialized adapter against it, then authenticate and match server-configured synthetic account IDs. Use a distinct QLT sandbox prefix and operator/viewer grants tied to the existing `baker`/`administrator` roles, respectively. Neither the general role nor the environment flag alone grants access. Apply the guard on page read and every command. This reuses the current App Router and Payload patterns present in `package.json` and source at the baseline, rather than the older stack transition note in `AGENTS.md`.
- KTD2. **Project immutable fixture facts, not time or hardware signals.** Keep one versioned server-side pack with fixed zoned times, a scenario-local step order and `sim:qlt` identities. Separate occurrence time from record/arrival time. Use different entries for sensor reading, correction, manual reading, fault start/recovery and bake observation. Key deliveries by fixture revision, device, source and stable measurement ID. Exact repeats collapse; a changed payload under the same key is a conflict, not a second reading. An explicit authorized fixture correction references the original, carries its own reason, actor, time and provenance, and preserves both records. Corrected values do not erase faults or historical alarm records. Batch/product pairs come from the versioned fixture registry, using synthetic batch identity and a pinned synthetic product/version, not a lookup of the latest production batch or publication. See [EVT-REQ-001](../specs/production-records.md#evt-req-001) and [REC-REQ-001](../specs/recipes.md#rec-req-001) for the contract inputs.
- KTD3. **Project device health and alarm handling separately.** For the fixture, run its numeric example only on a valid, mapped sensor reading with no active connection, sensor or calibration/measurement fault. Keep simultaneous fault reasons visible rather than using a last-event-wins flag. Missing input or mapping remains unknown; source recovery alone does not produce a trustworthy current reading. Require a fresh valid sensor reading after the relevant recovery. A manual reading is shown at its own time and source without clearing the sensor gap. Acknowledgment and linked action records do not change source health. An explicit fixture recovery only ends the source fault; no automated action closure or quality status exists.
- KTD4. **Append validated operator facts and issue receipts after commit.** Follow the private collection/transaction patterns in `src/collections/fermentation-observations.ts` and `src/features/fermentation-observations/access.ts`. Use one dedicated hidden QLT collection scoped to the fixture revision/device, with no public/admin collection read or mutation. Allow only an internal request grant bound to the authenticated actor and active transaction; use explicit actor access on user-facing Local API operations. Store versioned append-only facts and receipts together. Use unique journal-sequence and actor/request-key constraints to serialize accepted facts and deduplicate retries. Inside the transaction recheck the account and scope, validate the command and its fixture or journal references, and reuse the receipt for the same key and canonical command before checking expected head. A changed command with that key is a conflict. For a new key with a stale head, return stale without writing. An acknowledgment is unique per alarm occurrence; another request cannot add a second acknowledgment. After an ambiguous outcome, retry the same key and payload; do not generate a new key or report success optimistically. Do not copy FER’s photo or batch ownership model.
- KTD5. **Use a closed command vocabulary.** Only acknowledge a shown fixture alarm, append a maintenance item, or append a corrective action linked to a shown alarm/fault. Send only the allowed fixture step, action kind, target/result/evidence references, expected head and request key. Validate that targets and evidence are appropriate for the action and available by the selected fixture step, including historical alarms that remain available after recovery. Use the operator grant's fixed demo alias as both recorder and responsible person in this increment. Evidence is an allowlisted fixture ID or explicitly missing. The server stamps record time; occurrence time comes from the selected fixture step. There is no generic update, approve, remote alert, source upload or delete operation.

The public, browser-local MAP pattern would keep the demo smaller but could show only simulated authorization and would not prove confirmed writes after a lost response. The guarded store reuses established repository boundaries and is confined to disposable data. A live EVT adapter cannot satisfy R8. Neither alternative needs a design bake-off.

### High-Level Technical Design

**Read path and ownership:** journal page → verified sandbox/session → allowlisted fixture plus guarded journal read → pure projection → Polish workspace. The fixture owns observations; the journal owns human facts. The service joins them by stable identifiers and does not mutate either input while projecting.

**Command path:** operator selects a visible item → server derives authority and validates the envelope → private transaction verifies current authority, references and expected head → append and commit or resolve exact retry → receipt and authoritative refresh, or typed denial/invalid/stale/conflict/unconfirmed response. No transition on an unconfirmed response.

| Decision at read or write | Result |
|---|---|
| Sandbox absent or mismatched | Feature unavailable; no QLT data access |
| Verified sandbox but no allowed session/grant | No journal data or mutation |
| Viewer grant | Read only |
| Operator grant, valid supported command | Private append path |
| Operator grant, invalid or unsupported command | No append or receipt |

**Source lifecycle:** missing/unmapped → qualified fixture reading → active fault (last good remains historical) → recovered but no fresh data → qualified fresh reading. Independently, an alarm goes from unacknowledged to acknowledged. Linked actions appear in history and do not advance either source state or a decision state. A fixture step is a display cursor, not the journal’s persistent sequence; moving backward neither deletes writes nor exposes future fixture events as selectable targets.

**Cursor and receipt visibility:** show source facts and human entries only through the selected step. Keep the durable head separate from this filtered view. A command links to the stable alarm identity, not to the selected row position. Do not send unconsumed source facts or evidence options for later steps in the read response.

### Risks and Dependencies

- A convenient demo switch could expose real data or accept a real-looking procedure. KTD1 and KTD5 are the production-denial and admission boundaries. Do not add normal navigation or enable a shared deployment.
- A historical value, acknowledgment or completeness indicator can be mistaken for an all-clear. Give live-like claims no UI equivalent. Use explicit Polish text for stale, invalid, unknown, missing evidence and action status, not color alone.
- The only shared application storage change is additive collection registration and migration. No existing records are backfilled or rewritten. Verify the migration on a disposable pre-QLT baseline and characterize existing access outside the demo. Exact generated migration/type filenames and any adapter-specific conflict mapping are execution details, not prerequisites.

---

## Implementation Units

### U1. Build the fixture and projection

**Goal:** Give the workspace one deterministic, source-qualified demonstration timeline.

**Requirements:** R1–R3, R5, R6, R8. **Dependencies:** none.

**Files:** `src/features/quality-journal/schema.ts`, `src/features/quality-journal/fixtures.ts`, `src/features/quality-journal/projection.ts`, `src/features/quality-journal/projection.test.ts`.

**Approach:** Implement KTD2–KTD3. Define trusted timestamps, keyed fact types, alarm/occurrence identities and reference validation before building the UI. Use `src/features/flow-map/fixtures.ts` and `src/features/owner-dashboard/projection.ts` for fixture/projection boundaries, not runtime imports.

**Test scenarios:**

- Covers AE1. Select the initial fixture step and verify time with zone, source, °C, synthetic procedure/version and quality. Select the no-mapping case and verify that no range evaluation appears.
- Advance across the range, connection, sensor and calibration cases. Assert distinct reasons and no current in-range display on missing or invalid input. When two faults overlap, end one and assert the other remains visible.
- Show a fixed outage and a separately sourced manual reading inside it. Recovery without a new qualified sensor reading leaves current status unverified and the gap visible. A later fresh reading does not backfill the gap.
- Replay the same `S1` measurement twice, then a different payload under its ID, then an explicitly linked correction. Assert one original, a classified conflict, an attributable correction and no erased history.
- Covers AE3. Resolve the seeded batch/product and bake observation; missing, mismatched and unknown pairs remain unlinked without a latest-batch fallback.

**Verification:** Identical fixture steps and human facts give identical source states, alarm identities and traceability on repeat projection.

### U2. Guard and persist authorized journal entries

**Goal:** Confirm operator actions only when the protected synthetic journal has accepted them.

**Requirements:** R4–R8. **Dependencies:** U1.

**Files:** `src/features/quality-journal/access.ts`, `src/features/quality-journal/service.ts`, `src/features/quality-journal/journal.actions.ts`, `src/features/quality-journal/journal.actions.test.ts`, `src/collections/quality-journal.ts`, `src/payload.config.ts`, `src/migrations/index.ts`, generated migration and snapshot in `src/migrations/`, `src/tests/quality-journal.integration.test.ts`.

**Approach:** Implement KTD1 and KTD4–KTD5. Keep fixture data on the server and return only the selected projection and allowed command options. Seed synthetic grants only in the disposable harness. Use `src/features/fermentation-observations/observation.actions.ts` for typed failures and `src/tests/fermentation-observations.integration.test.ts` for real isolated storage assertions. Regenerate Payload artifacts only where the repository requires them.

**Test scenarios:**

- Persist each of the four maintenance kinds and read back actor, times and selected or missing evidence; persist a corrective action only against a valid target and preserve its result/evidence history.
- Deny anonymous, unmapped, revoked and viewer writes before any QLT append. Reject actor overrides, real or unknown IDs, approval operations and targets from later steps. Deny direct collection access even for a signed-in allowed demo account. Missing target confirmation or mismatched initialized target denies both page data and commands.
- Acknowledge one alarm, then submit another acknowledgment under a fresh request key. History has one acknowledgment and no corrective action. A distinct valid action subsequently appends without changing the source health.
- Simulate a failure before commit and assert no write and no success. Simulate loss of a successful response and retry the original envelope; get the committed receipt with no duplicate. Retry with altered input under that key and get conflict.
- Run two new commands from the same head against the disposable database. At most one commits against that head; the loser gets stale or unconfirmed, with no partial rows, and reconciliation comes from a fresh read or exact retry.

**Verification:** Reload returns only committed, authorized history. Reusing the request identity cannot duplicate an action or make a failed write look confirmed.

### U3. Expose one Polish demo workspace

**Goal:** Let a synthetic operator inspect alarm history and record evidence without mistaking the demo for monitoring.

**Requirements:** R1–R8. **Dependencies:** U1, U2.

**Files:** `src/app/(app)/quality-journal/page.tsx`, `src/features/quality-journal/components/QualityJournal.tsx`, `src/features/quality-journal/components/QualityJournal.module.css`, `src/features/quality-journal/components/QualityJournal.test.tsx`.

**Approach:** Follow the dynamic page pattern in `src/app/(app)/owner-dashboard/page.tsx`, the form states in `src/features/fermentation-observations/components/BatchWorkspace.tsx` and `docs/design-system.md`. Open with `Dziennik urządzenia — demo` and a persistent synthetic label. Put read quality/history ahead of operator forms. Show fixed step controls, accessible alarm/action lists, and qualified batch and evidence fields. Hide write affordances for viewers. Keep draft and original request on a timeout, disable duplicate submissions while pending and re-read after confirmed save or stale response.

**Test scenarios:**

- Covers AE2. Acknowledge at `08:05`. Move to `09:00` and `10:00` to add cleaning and repair without proof, then record a corrective action against the same alarm from a later step. Verify the four records remain distinct, their fixture occurrence times survive reload, and missing proof is shown in text. Step backward and confirm future records disappear from the view without being deleted.
- Select connection loss after a good reading and verify the prior reading is labeled historical. Move to a step with an unknown batch and verify the explicit missing-traceability state.
- On an unconfirmed result show `Nie potwierdzono zapisu`, keep form and request identity, and render no successful entry until official readback. On denied/read-only paths show no operator controls or hidden data.
- Use keyboard only to select a step, inspect the alarm, submit or retry a form, and reach its status message with sensible focus. Mobile and tablet views preserve evidence labels without relying on color.

**Verification:** Operator and viewer can complete their allowed paths using the same evidence projection. UI contains no approval, ingest or device-control affordance.

### U4. Prove the built demo and document its limits

**Goal:** Produce reproducible, source-qualified evidence without advancing hardware or release gates.

**Requirements:** R1–R8. **Dependencies:** U1–U3.

**Files:** `scripts/quality-journal-smoke.ts`, `src/tests/fixtures/quality-journal-smoke.ts`, `package.json`, `docs/verification/quality-journal.md`, `docs/index.md`.

**Approach:** Use the owned loopback and disposable-target pattern in `scripts/owner-dashboard-smoke.ts` and the readback pattern in `scripts/fermentation-observations-smoke.ts`. Run with separate, disposable synthetic actors. Dispose of harness-owned targets only. Link the evidence from the docs index without marking the canonical task fully done or changing QLT/ASS release gates.

**Test scenarios:**

- Built server denies the workspace without its sandbox binding; bound server denies anonymous/ungranted access, renders viewer-only read, and allows an operator cookie-authenticated command. Direct QLT collection CRUD is denied and another app path still behaves as before.
- Run an operator flow through a fault, acknowledgment and corrective action. Verify the fixture history remains intact and committed journal entries can be read after process restart against the same disposable target. Reusing the original command yields the original receipt.
- Apply the additive migration to a disposable pre-QLT baseline. Verify existing application records remain unchanged and no live source integrations or seeded real profiles are needed.
- Browser review exercises known/unknown batch, missing proof, failure/timeout feedback and persistent demo labeling with keyboard, phone, desktop and production-tablet viewport. Record actual checks and skips separately.

**Verification:** Evidence distinguishes built-server behavior, browser results and unrun checks. It cites the covered QLT AC portions and explicitly excludes hardware trials, QLT-002 approval and actual-data release.

---

## Verification Contract

These are execution checks, not results from planning. Use the repository Node pin and disposable targets as required by `docs/index.md`.

| Check | Evidence expected |
|---|---|
| `npm run test` | New projection, action and UI tests and existing regression suite |
| `npm run test:integration` | Isolated storage, concurrent write, authorization, duplicate and unconfirmed-write proof |
| `npm run lint`, `npm run typecheck`, `npm run security` | Repo checks; report security findings or skips rather than claiming success |
| `npm run build`, then planned `npm run test:quality-journal:production` | Built-cookie flow, guard and collection denials, migration and restart readback on disposable targets |
| Browser checks in U3/U4 | Polish evidence states, keyboard/focus, zoom and narrow/desktop/tablet layouts |

---

## Definition of Done

- U1–U4 meet their verification outcomes with recorded receipts. If required proof is missing, record the gap rather than marking that outcome complete. Follow [Common Evidence](../projects/README.md#common-evidence) for baseline, date, exact requirement results, permissions, failed writes and skipped checks.
- Journal history identifies actor, provenance and evidence gaps. One source observation counts once, and neither an acknowledgment nor an unconfirmed save substitutes for a corrective action.
- The workspace fails closed outside its disposable boundary. No live thresholds, data or control path enters the increment. No task, test or demo claim confers release approval.
- Remove temporary experiments and harness-owned artifacts. Keep unrelated plans and canonical scope unchanged.
