---
title: Persistent Site Activity - Plan
type: feat
date: 2026-12-08
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Persistent Site Activity - Plan

## Goal Capsule

- **Objective:** A baker can reopen a synthetic batch card and trust it to show which activity commands actually committed, even after losing the response or restarting the app.
- **Means:** Protected app pages and one transactional stream per site in the existing owned SQLite sandbox (KTD1–KTD4).
- **Authority:** [TASK-OBS-001](../projects/production-recording.md#task-obs-001) sets delivery scope; [EVT](../specs/production-records.md), [PRC](../specs/process-execution.md), [REC](../specs/recipes.md), [DEC-002](../decisions.md#dec-002) and [assurance](../engineering-assurance.md#ass-integrity) govern behavior and release. This plan covers only the first synthetic slice.
- **Stop conditions:** Stop if the target is unconfirmed, if the adapter cannot keep the full operation on one transaction, or if proof requires changing the approved partition or accepting real data. Do not silently downgrade atomicity or permissions.
- **Execution profile:** The implementer delivers and verifies the bounded slice; the caller owns shipping and any separate approval for real use.

---

## Product Contract

### Summary

Add a protected synthetic batch list and card with create, start, stop, phase transition and anonymous person-count commands. Pin creation to an existing published recipe and reopen a versioned projection of committed activity history.

### Problem Frame

The public map fixture demonstrates process playback, not durable confirmation. A baker who loses a response on one device needs to tell whether a transition happened, without repeating it or showing a half-transition on another device.

### Actors

- A1. A synthetic operator records batches and activities in granted sites.
- A2. A synthetic viewer reads granted batches but cannot write. A signed-in account without an applicable grant has no recorder access.

### Key Decisions

- **DEC-002: one durable ordered stream per site, with atomic command groups and replay at complete-command boundaries** (session-settled: user-approved — chosen over per-batch streams and a global stream: shared dependencies need a common site order, without ordering independent sites together). Governs R1, R2, R6.

### Requirements

**Durable confirmation**

- R1. Persist versioned event envelopes ordered by server-assigned site sequence, with contiguous positions for each command and distinct occurrence and recording times ([EVT-REQ-001](../specs/production-records.md#evt-req-001), EVT-REQ-004; EVT-AC-001/002).
- R2. Validate permissions, expected dependency versions and invariants before committing a whole command and its receipt. An authorized identical retry by the same actor within the site returns the original receipt before any stale-version rejection; changed content with that key conflicts (EVT-REQ-008; EVT-AC-003/006/007).
- R3. Allow only manual-origin actions in a confirmed, owned, synthetic-only target. Enforce server-side role, site and view scope for every read, write and receipt; simulation remains isolated (EVT-REQ-007; EVT-AC-006).

**Activity and card**

- R4. Create an unstarted batch from a permitted exact publication and positive planned piece count, deriving any displayed planned mass from the frozen baseline (EVT-REQ-003; EVT-AC-001; REC-REQ-001/002, DEC-001 only where applicable). Preserve the publication identity and values after edits or republication.
- R5. Record a named phase or task, its stop, a same-instant phase transition and integer nonnegative count changes. Keep nested work separate from passive elapsed time and label anonymous labor as declared, not unique attendance or allocated cost (EVT-REQ-004–006/010 in activity scope; EVT-AC-002/004/005/007/009 in scope; PRC-REQ-001/004/006–007; WRK-REQ-001).
- R6. Reopen or refresh a read-only, scope-bound snapshot of complete commands and show confirmed history, active activities, elapsed time and labor separately. Readback must not append anything or infer transfers, equipment occupation or actual yield (EVT-REQ-009/014–015; EVT-AC-008/012/016 in scope).

### Acceptance Examples

- AE1. Covers R1, R2, R5. At 08:45 a transition completes autolyse and starts bulk. A reader sees both or neither. If the reply is lost after commit, the same authorized command returns the same receipt and no extra events even after restart.
- AE2. Covers R1, R2, R3, R6. Two writers stop the same activity at the same expected version; one commits and the other conflicts after rechecking. A newer write on an unrelated batch does not stale the first batch. A different site has its own sequence and cannot use the first site's card, receipt or read point without the applicable grant.
- AE3. Covers R4, R5, R6. Create 20 planned pieces from v1, publish v2, then reopen the v1 card. Folding for 5 minutes with one person during bulk yields 5 person-minutes without ending bulk; shaping for 10 minutes with one and 20 with two yields 50 person-minutes.

### Scope Boundaries

- No real accounts or data, individual worker identity, approved-plan execution link, stock writes, production KPIs, automatic device input, scheduling policy or food-safety decisions. No generic event CRUD or public stream. A synthetic use of the manual command path is labeled synthetic; it is not a MAP simulation import.
- **Deferred to follow-up work:** corrections (OBS-002), transfers/losses (OBS-003), resource claims (OBS-004), observed yield, full observation context and reporting, full real-data release evidence, MAP LIVE and durable shift REPLAY (MAP-002/003). Prove activity projection parity in isolation only; no renderer, fixture schema, live adapter or transport changes. Quantity, correction and resource clauses of the linked ACs remain unproved.

---

## Planning Contract

### Assumptions

- The workspace will be named `/production-records`. Fixtures will supply two labeled sites, synthetic publications and separate site-scoped operator/viewer grants. This is a local allowlist, not a tenancy or production role model. One grant can cover the batch list for its site; a batch card further narrows that view. No global access for administrators.
- Use explicit batch identity as the expected-version scope for this slice, with stable activity IDs inside the batch. Commands have no cross-site dependencies. No generic resumer is needed: provide the DEC-002 snapshot alternative on every authorized refresh, retaining the scoped complete-command position in the server read model.

### Key Technical Decisions

- KTD1. **Reuse the owned-file guard and dedicated write transaction.** At `fd00909`, `src/payload.config.ts` uses `src/db/sqlite.ts`; the adapter opens a dedicated libSQL connection with `BEGIN IMMEDIATE` and closes it on commit/rollback. This matches [SQLite transaction isolation](https://www.sqlite.org/isolation.html). Fit the recorder to it rather than add a driver, mutex, second database or global adapter change. The file's writer lock also serializes unrelated sites physically; it does not define semantic ordering or expected versions across them. Short snapshot reads may use the same transaction wrapper in this sandbox to avoid inconsistent multi-query reads; they never mutate business state. Verify same-session reads and writes explicitly, including the adapter's missing-session failure path.
- KTD2. **Persist append-only groups and envelopes, not mutable snapshots.** A command record owns `(site, actor, requestKey)`, a versioned canonical fingerprint and an immutable receipt with event IDs and inclusive sequence bounds. Events have unique IDs and unique `(site, sequence)`, and link to their group. Use the latest committed group end for the selected site as the allocation point, starting at zero; consume positions only on commit. Group, all events and receipt commit together. Batch revisions advance once per affected batch per command and come from its committed history, not the site head. Index the site/group and site/batch reads. The locked transaction and DB constraints, not process memory, enforce integrity. Keep the synthetic ledger small; no projection cache, outbox or asynchronous writer until a measured need exists.
- KTD3. **Keep session, role, site and publication checks at the server boundary.** Use shared sign-in as navigation only. Follow `src/features/quality-journal/access.ts` for confirmed canonical local file, private owned directory/database and transaction-bound request authority. Recheck target, current user and grant in the same live transaction before touching receipt/history. Follow its opaque service grant and explicitly enforced Local API access. New collections are hidden from admin UI and deny generic access, updates and deletes; prove hooks also reject app-service bypasses. An allowlisted baker may operate and an allowlisted administrator may view, following the existing synthetic pattern, not a global permission change. Resolve site and granted batch scope on the server; request IDs are selectors, never claims of authority. Scope every lookup and authorize affected batch data before returning any receipt, including mismatches. Reuse the publication collection's access check and validate the specific site's synthetic publication allowlist before selecting by exact ID. Do not accept client-supplied actor, source or frozen recipe values.
- KTD4. **Serve one scoped snapshot, without incremental transport.** Fold committed groups in sequence, validating version, size/order and linkage before exposing the projection. Read the matching site high-water mark and batch data coherently in the same snapshot. The internal read point binds site, view, current grant scope and last complete position; do not expose raw site counters, other batch IDs or hidden activity in client DTOs. Never accept a client read point as authority. An interrupted or superseded response leaves the last confirmed state intact; a fresh authorized snapshot replaces it, not merges it. A changed scope requires a new snapshot; if lost entirely, clear previous protected data. The local timer is display-only, uses the committed start and may not synthesize events.
- KTD5. **Keep command intent stable across delivery failures.** Canonicalize the validated command including kind, target, occurred time, expected revision and semantic payload. Retain the same key and payload during ambiguous delivery; never refresh the expected version on an automatic retry. Recheck permissions before comparing fingerprints. Distinguish invalid input, denial, domain conflict and unavailable/unconfirmed storage. An attempt blocked by the database writer lock gets a bounded retry from a new transaction or an explicit retryable response, never a fabricated stale conflict or success. Return a new receipt only after commit has succeeded. Authenticated read failure is not an empty batch list.

### High-Level Technical Design

**Write data flow:** cookie-authenticated action → owned-target and site gate → locked transaction with fresh actor and scoped receipt lookup → pinned publication or current batch fold → append command group and event envelopes → commit → receipt → authorized snapshot refresh.

**Write branches:** deny before revealing history; replay an identical authorized receipt; conflict on changed content or a stale affected batch; otherwise append all events or roll back. An ambiguous reply requires reconciliation, not a second intent.

**Activity lifecycle:** create batch with no activity → start named phase/task → active with zero or more contiguous count changes → completed. A transition completes the old phase and starts the next at one boundary. Nested work does not close its phase. Stop cannot predate the start or latest segment boundary; reject out-of-order count changes in the affected operation rather than rewriting confirmed segments.

**Stored shape:** site → ordered command groups → contiguous event positions; each event points to its affected batch and, where applicable, activity. A batch's creation event pins the exact publication and the derived planned quantity basis. Receipt identity is orthogonal to event identity.

**Read data flow:** same-site list/card scope → one committed read image → fold complete groups by sequence → filtered DTO and internal read point. If an unknown schema or inconsistent group is found, return a source error rather than skip or partially show it.

### Baseline and Impact

- `src/features/auth/session.server.ts` checks sign-in, not recorder permissions. `src/features/quality-journal/access.ts` also checks the configured adapter URL and re-reads the role in the transaction. Reuse this boundary, not the journal's `expectedHead` semantics: a site head is not a batch version.
- `src/collections/recipes.ts` already has immutable `Publications` with `versionKey`, audience and frozen snapshot; a baker sees baker-audience publications. `src/features/recipes/scaling.ts` computes from that snapshot using existing precision. Do not look up the latest recipe on card reopen or widen publication read access.
- The configured collections contain no recorder. Existing `src/migrations/index.ts`, `scripts/migrate.mjs`, quality-journal integration and `scripts/quality-journal-smoke.ts` give migration, sandbox and proof patterns, not OBS runtime evidence. Keep schema changes additive and leave recipe editing, shared sign-in and public MAP behavior unchanged. The synthetic grant includes account IDs for audit provenance, not employee identity for labor segments.

---

## Implementation Units

### U1. Recorder command semantics and card projection

- **Goal:** Define the versioned activity-only contract and deterministic projection.
- **Requirements:** R1, R4–R6. **Dependencies:** none.
- **Files:** Create `src/features/production-records/schema.ts`, `src/features/production-records/projection.ts`, `src/features/production-records/commands.ts`, `src/features/production-records/projection.test.ts`.
- **Approach:** Use strict command and stored event schemas with explicit `phase`/`task` type, occurrence time with offset, separate persisted server recording time, and active/passive/support classification per PRC. Count starts at one for active work by default; passive may be zero. Compute closed segments and time from timestamps without depending on wall clock in the fold. Use an explicit as-of value for running displays. Surface contextual gaps and distinguish plan from observation.
- **Patterns to follow:** `src/features/recipes/scaling.ts` for frozen inputs and `src/features/quality-journal/projection.ts` for a pure view; do not adopt MAP-specific topology or import contracts.
- **Test scenarios:**
  - Covers AE3. Check 45 minutes of autolyse at zero steady labor, 5 person-minutes folding during bulk, and 50 person-minutes shaping with count changes. Include 30 minutes at count two → 60 person-minutes.
  - A 23:00–01:00 interval with the same offset yields 120 minutes. A late independent fact preserves occurrence time and does not change sequence order.
  - Reject stop without start, duplicate start of the same run, stop before start or latest count boundary, fractional/negative counts, and unnamed activity; none produce events.
  - Compare normalized manual and equivalent synthetic activity inputs in memory. Confirm equal activity/labor projection, separate parallel declarations and no fabricated transfer, equipment state or actual yield.
- **Verification:** Deterministic results from versioned envelopes; invalid sequencing and unknown versions cannot become partial views.

### U2. Persist command groups and enforce scoped access

- **Goal:** Commit and read complete groups through the confirmed SQLite target.
- **Requirements:** R1–R4, R6. **Dependencies:** U1.
- **Files:** Create `src/collections/production-records.ts`, `src/features/production-records/access.ts`, `src/features/production-records/service.ts`, `src/tests/production-records.integration.test.ts` and the next additive migration under `src/migrations/`; update `src/migrations/index.ts`, `src/payload.config.ts` and `payload-types.ts`.
- **Approach:**
  1. Register group/event collections and constraints per KTD2. Bind every access-controlled call to the transaction and scoped grant per KTD3; reject an absent or closed transaction session.
  2. Resolve and freeze the allowed publication identity, label/version and computed quantity basis when creating a batch. Store the integer planned pieces; if retaining computed grams, use the canonical DEC-001 representation from the existing scaler, not JS float arithmetic.
  3. Attach versioned readback per KTD4 and classify failures per KTD5. Smoke the migration path on an owned baseline copy as well as a fresh sandbox. Do not run sandbox resets or migrations on unconfirmed targets.
- **Patterns to follow:** `src/features/quality-journal/access.ts`, `src/features/quality-journal/service.ts`, `src/tests/quality-journal.integration.test.ts`, and `src/db/sqlite.ts`.
- **Test scenarios:**
  - Covers AE1. Inject failure after the first event insert and before receipt/group commit; a separate reader after rollback finds neither event, no receipt and unchanged position/revision. Retry with the same key commits both consecutive events. A reader arriving mid-write sees a complete old/new state or a retryable read failure, never one event of the pair.
  - Covers AE2. Coordinate two independent SQLite connections or app processes at the same batch revision. Hold one writer, observe contention in the other, release the first and let the second re-enter with unchanged intent; the second conflicts and no extra position is consumed. In a separate race both independent batches commit at distinct positions even with unchanged pre-race batch revisions.
  - Use the same key in two granted sites and under two different granted authors; assert independent key scopes. Attempt foreign batch/publication/read point, withdrawn grant, changed role, unauthenticated access or viewer write; assert non-disclosure and unchanged ledger/receipts. Same-key changed content conflicts only after authorization.
  - Attempt live-table CRUD through generic REST/Local API as signed-in admin/operator without the service grant; it denies. Simulation/import, invalid publication/draft, wrong target and missing transaction fail closed. Verify receipt replay does not run publication/command effects again.
  - Covers AE3. Pin v1, then edit and publish v2; a fresh read still shows v1 and its planned quantity. Additive migration preserves existing publication and protected baseline rows.
- **Verification:** Independent DB readback confirms positions, versions, receipts and both site partitions; no test relies on an in-memory repository or a single connection for race evidence.

### U3. Protected synthetic batch workspace

- **Goal:** Make the bounded recorder usable without Payload Admin.
- **Requirements:** R2–R6. **Dependencies:** U2.
- **Files:** Create `src/app/(app)/production-records/page.tsx`, `src/app/(app)/production-records/[siteId]/[batchId]/page.tsx`, `src/features/production-records/record.actions.ts`, `src/features/production-records/record.actions.test.ts`, `src/features/production-records/BatchCard.tsx` and `src/features/production-records/BatchCard.module.css`.
- **Approach:** Use the shared login with safe return path. Use request-scoped server reads and feature actions. Do not share or persist protected projections in a client or server cache across users or sites. Show site/batch on each operation, Polish text states, publication, planned pieces, running activity/elapsed time, history and labor; label absent equipment/actual amounts `Brak danych`. Expose the five commands only to operators. Use confirmation-only updates, with the original pending key/payload retained across an in-page network interruption. If the page reloads, fetch confirmed history and do not silently generate a replacement command; make unconfirmed submissions distinguishable from accepted history.
- **Patterns to follow:** `src/features/auth/session.server.ts`, `src/features/quality-journal/journal.actions.ts`, [design system](../design-system.md).
- **Test scenarios:**
  - An authorized viewer can reopen a known card without write controls; a direct mutation still denies. Anonymous deep links enter shared sign-in; wrong-site or grantless sessions see no batch or recipe data.
  - Covers AE1, AE3. Enter autolyse → bulk plus folding → shaping on a synthetic card. Reopen the history and retain v1. A dropped response shows an unconfirmed state until same-intent retry or authorized readback. A failed refresh does not show success or empty data.
  - On phone and tablet, use keyboard and visible focus, verify large named actions, readable errors and distinct loading/empty/pending states, and confirm the display timer advances without ledger writes. A start labeled `Wypiek` leaves occupancy and actual quantities unknown.
- **Verification:** Signed-in app read/write matches the integration contract without leaking storage, role or site authority into client-controlled fields.

### U4. Fault and restart evidence on the built app

- **Goal:** Prove the integrity and access boundary through independent processes and actual cookie-backed routes.
- **Requirements:** R1–R6. **Dependencies:** U2, U3.
- **Files:** Create `scripts/production-records-smoke.ts`, `docs/verification/production-recording.md` and `docs/architecture/production-recording.md`; update `package.json` for the scoped smoke and `docs/projects/production-recording.md#task-obs-001` for verified receipt only.
- **Approach:** Use an owned temporary directory and loopback built server, synthetic grants and migration fixture. Control failure timing in the harness, not through an externally reachable production fault endpoint. Record hashes or counts plus stable receipt fields, not account secrets or raw cookies. During unavailability, keep actions unconfirmed and reconcile authorized history before re-entering intent. Treat restart against the original file and a separately verified restore as different proofs.
- **Patterns to follow:** `scripts/quality-journal-smoke.ts` and `scripts/production-plans-smoke.ts` for owned target, cookie and independent readback.
- **Test scenarios:**
  - Covers AE1. Drop the reply after an independently observed commit. Advance the same batch revision with a separate authorized command. Stop the original server, start a new process on the same file and send the original key/body with a fresh authorized session. Verify identical event IDs, bounds, original revision and recorded time despite the newer batch version, then verify changed payload conflicts. Separately kill before commit with one staged event and prove nothing survives.
  - Covers AE2. Run two authenticated writers with distinct keys at the same revision and observe exactly one committed terminal change. Run the independent-batch and second-site cases against the same SQLite file to distinguish serialization from partition semantics.
  - Verify anonymous, wrong-role, revoked and wrong-site page/action/direct persistence access, including stolen or stale read identifiers. Before/after snapshots prove no unauthorized mutation. Public MAP remains fixture-only and cannot read or alter OBS rows.
  - Restore a verified SQLite backup into another confirmed isolated target with matching synthetic grant setup; independently verify v1 provenance, complete transition, scoped history and replayable receipt. Do not label same-file restart alone as backup/restore.
- **Verification:** Distinguish executed unit, integration, built HTTP, browser and restore evidence by SHA and environment; list failures and skips without advancing deferred task state.

---

## Verification Contract

- Baseline and regression gates for implementation: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:integration`, `npm run build`, `npm run security`. Verify the new integration file is selected by the integration runner. Use existing recipe integration and quality-journal tests to protect unchanged access/persistence paths.
- Run the planned `npm run test:production-records:production` against an explicitly confirmed disposable target after a build. Include MAP isolation, the browser checks in U3, and readback after denied and interrupted actions. Do not run fault or reset work against an ordinary development or real database.
- Record exact exercised clauses of EVT-AC-001–009/012/016 and PRC/WRK references. Identify excluded correction, resource, quantity, context and live clauses instead of marking whole criteria passed. ASS-004 receives only the applicable synthetic failure evidence. P0/P1 and any applicable P2 or legal/operational review remain separate release gates.

---

## Definition of Done

- U1–U4 pass their applicable checks and the evidence names the target class, code revision, outcome and any skipped checks. No untested proof is marked complete.
- A synthetic operator can create, transition, change count and reopen the same pinned card. A viewer can read only the granted scope. Rollback, timeout, restart, and competing writers preserve complete groups and recovery of the original receipt without duplicate effects.
- No generic write route, reset fallback, runtime fault-injection endpoint, real-data path, new global decision or changes to the public MAP demo. Remove abandoned attempts and temporary state. Keep repository task state evidence-based and leave the wider OBS/ASS/MAP work undelivered.
