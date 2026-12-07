---
title: Fermentation Batch Observations - Plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Fermentation Batch Observations - Plan

## Goal Capsule

- **Objective:** A baker can reopen a batch and see what was observed, by whom and when, including what was missing or subsequently corrected.
- **Means:** Private, append-only FER batch records pinned to recipe publications (KTD1–3).
- **Authority:** [TASK-FER-001](../projects/fermentation.md#task-fer-001) owns delivery scope and state; [FER](../specs/fermentation.md) owns behavior, with REC and EVT as linked contract inputs. Decisions and assurance policy govern their respective boundaries. This plan specifies implementation only.
- **Execution profile:** `feat/fermentation-observations`, baseline `822864a`. Implement and verify on disposable synthetic data when separately authorized. The repository owner controls implementation handoff; named release, operations and privacy owners control actual use.
- **Stop conditions:** Stop dependent work if it requires shared EVT ordering/replay or another producer's facts that are not available. Do not collect actual data or deploy the workspace to actual users before the applicable gates below are met.

---

## Product Contract

### Summary

Add a Polish workspace for recording and reopening a bakery batch's manual fermentation observations, baker's assessment and optional crumb photo. Preserve the original records and expose corrections as history.

### Problem Frame

Recipe settings and calculator estimates do not show what happened to a particular batch. Without a sourced record, a later reader cannot distinguish an actual reading from a guess, or recover the recipe context after an edit.

### Requirements

**Context and measurements**

- R1. Pin each batch to a published recipe version and preserve flour, hydration, inoculum, salt and dated starter history with their sources and bases. Show missing or ambiguous values without guessing. [FER-REQ-001](../specs/fermentation.md#fer-req-001), [REC-REQ-001](../specs/recipes.md#rec-req-001).
- R2. Show actual bulk, proof and retard boundaries and timestamped, sourced temperatures by dough, ambient or equipment location. Preserve overnight times and distinguish missing intervals and unqualified inputs from readings. [FER-REQ-002](../specs/fermentation.md#fer-req-002), [EVT-REQ-001](../specs/production-records.md#evt-req-001) as provenance input only.
- R3. Accept available pH, acidity, humidity and starter activity with their applicable methods and units; absence never blocks temperature/time history or becomes zero. [FER-REQ-003](../specs/fermentation.md#fer-req-003).

**Outcome and protected history**

- R4. Let the authorized baker attach actual elapsed time, expansion with a basis, volume, a crumb photo and a human assessment to the batch. Show the assessment author/time and identify absent evidence. [FER-REQ-004](../specs/fermentation.md#fer-req-004).
- R5. Enforce access on writes and all current/pinned read paths. Preserve corrections with target, expected version, reason, author and before/after rather than changing past records; validate all existing dependencies before acceptance. [FER-REQ-009](../specs/fermentation.md#fer-req-009) and [FER-AC-007](../specs/fermentation.md#fer-ac-007) only for the task's permission/history slice; [EVT-REQ-002](../specs/production-records.md#evt-req-002) as correction input.
- R6. FER-001 records and reads observations only. It never predicts, calibrates, signals automated readiness, approves HACCP, or makes safety decisions. Use Polish application copy per [UI policy](../design-system.md#ui-accessibility).

### Key Flows

- F1. The baker selects an accessible REC publication, records context, then enters stages, readings and explicitly known gaps as they become available. Each accepted save can be reopened independently. Covers R1–R3, R5.
- F2. The baker adds a measured result and any available assessment/photo. The same batch shows the new facts without inventing a verdict for unassessed batches. Covers R4–R6.
- F3. An authorized reader reopens the current record or an exact prior version. An authorized baker can append a reasoned correction from the current view; an unavailable, denied or stale operation is never presented as a successful write. Covers R1–R6.

### Scope Boundaries

- No shared EVT stream, OBS recorder, start/stop automation, PLN handoff, stock/labour/resource facts, live sensor ingestion, or MAP integration. FER is neither required by investment scenarios nor a replacement for supplied PRC windows.
- No interpolation, camera monitoring, worker evaluation, photo analysis, exports, or automation APIs. Revisit integration only when another qualified consumer needs it. Leave the existing calculator and mock bake history unchanged.

#### Deferred to Follow-Up Work

- [TASK-FER-002](../projects/fermentation.md#task-fer-002) owns model baseline, calibration, uncertainty, control windows, deviation alarms, validation and prediction-version history. FER-REQ-005–008 and the calibration/recalculation portion of FER-REQ-009/FER-AC-007 are not delivered here.

---

## Planning Contract

### Assumptions

- Use a local batch dossier without shared collaboration or ownership transfer. Provisional least-privilege mapping: a `baker` owns and may read, append or correct their own batches; an `administrator` has oversight read only; `editor` and anonymous users have no FER access. Confirm the deployment's actual role assignments and oversight purpose before real use. Existing recipe roles do not themselves grant FER approval rights.
- Use one optional crumb image per effective result; past revisions can retain prior images subject to approved retention. Bounds below are engineering limits for the first deployment, not bakery, evaluation or legal standards.
- Manual readings may cite an instrument or paper record but do not claim instrument integration. User-entered assessment definitions are source material, not configurable global thresholds. Synthetic fixtures can supply example definitions without setting policy.

### Key Technical Decisions

- KTD1. **Keep a FER dossier, not an EVT stream.** Create an opaque FER batch key and immutable, versioned dossier revisions in local SQLite; one context creation, one new fact or one reasoned correction per command. Use stable fact IDs and a batch-local revision number for optimistic concurrency and exact-document readback, not EVT `sequence` or global replay. `schemaVersion`, revision/fact IDs, local batch ID, applicable local stage ID, `occurredAt`, server `recordedAt`, `source` and authenticated actor preserve the relevant EVT provenance. Keep the REC publication ID/version key and a minimal frozen extract from the authorized publication at creation. Never read a live draft to fill it. This route needs neither OBS delivery nor [DEC-002](../decisions.md#dec-002); if shared ingestion or shared corrections become required, stop at that integration boundary. [DEC-001](../decisions.md#dec-001) is accepted: persist dependent salt/REC masses in canonical gram precision through existing REC helpers; do not apply the mass rule to percentages, temperature or volume.
- KTD2. **Use one validated projection for current, pinned and corrected readback.** Store typed revision payloads, with append and correction distinct. Corrections target a stable fact (or context/result subrecord), reference the expected head and retain server-derived before/after plus author/time/reason; they cannot rebind the batch, publication or submitter. Validate the projected dossier and referenced facts, then append or reject atomically. For example, shortening a completed stage past an attached reading is a conflict naming the dependent reading; never move it automatically. Fold revisions up to the exact authorized anchor, paginate dossier lists/audit history, fail closed for corrupt or missing links and avoid serializing photo bytes in projections. Keep receipt order distinct from occurrence ordering; sort timed points by instant with a stable tie-break.
- KTD3. **Authenticate all entry points; use a single transaction for one save.** Reuse the recipe login, fresh actor context and explicit `overrideAccess: false`; mainline Payload guidance is not evidence of pinned 3.x defaults. Scope every read, including images and retries, to the allowed owner/oversight role **and** current REC-publication visibility before decoding or returning the dossier. Missing or inaccessible batch/anchor/image yields a generic unavailable state without metadata; an unknown anchor never falls back to latest. Deny generic FER REST and Admin CRUD including reads; use dedicated server actions/pages and a private image route. Make the append and internal-read capabilities request-scoped and unforgeable from client input. Collection hooks reject invalid shape, unauthorized mutation and actor substitution even if generic access is bypassed. Within the existing SQLite transaction wrapper pattern, revalidate access and check actor/request-key receipt before head comparison. Same key and canonical command (including file input digest) returns the original receipt; changed input or stale expected head conflicts with no partial state. Enforce unique actor/request key and batch/revision constraints. Use a retryable failure for transient contention and show no success until commit.
- KTD4. **Keep photo bytes private and atomic.** For one optional JPEG/PNG attachment, prefer a bounded separate payload row in the same SQLite transaction as its result revision. Store only normalized JPEG bytes as bounded base64 text with opaque ID, batch, digest and dimensions; avoid a public file tree, separate object-store commit, and orphan cleanup races. Authorize before processing and again on commit. Cap source files at 6 MiB within the existing 8 MB action body limit, decoded dimensions at 24 megapixels and stored JPEG at 512 KiB with a 1600 px longest side. Use `sharp` as a direct, lockfile-pinned dependency (baseline already locks transitive `0.35.5`; verify the supported secure version at implementation). Validate actual JPEG/PNG signature and decoder format, accept a single still image, apply orientation, re-encode, and strip metadata including GPS. Reject invalid or oversized images before writing; no original filename, URL or unprocessed bytes persisted. Use a same-origin authenticated GET at `/fermentation-observations/[batchKey]/photos/[photoId]` that verifies the photo is referenced by an authorized revision of that batch, returns fixed `image/jpeg`, `nosniff` and `Cache-Control: private, no-store`, and never passes through a shared optimizer. See [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) and [Sharp output documentation](https://sharp.pixelplumbing.com/api-output/). At expected small volumes the single backup/commit boundary wins over a filesystem or remote bucket. Measure restore size/time before actual release; no guessed retention period.
- KTD5. **Represent qualification, not plausibility.** Server-validate timestamps as calendar date/time with explicit offset and zone (check consistency; reject nonexistent or unresolved ambiguous local time). Persist instant and input zone/offset, derive elapsed minutes across midnight/DST, and allow late entries. Stage kinds are `bulk`, `proof`, `retard` with stable IDs and independently known start/end; reject an end without a start or earlier than start, and do not infer missing boundaries. Present separate rows for timestamped points and reported gap intervals; never connect points or infer a gap tolerance. Distinguish missing, ambiguous/unqualified and recorded values. Temperatures use °C plus location and source; pH is unitless, humidity is %, acidity records supplied method/unit or remains visibly unqualified, starter history/activity includes dated source and applicable method/unit. Preserve exact decimal quantities and explicit unit/basis; calculate volume delta only from compatible measured before/after volumes, with explicit starting volume as basis, without rewriting inputs. Assessment is sourced qualitative text or a result linked to a supplied scale/readiness definition, with author, assessment time and qualification; no built-in scale, threshold or automatic interpretation.

### High-Level Technical Design

For KTD2, an append may supply the first end for an existing stage or the first assessment/photo for an existing result, each with its own provenance and stable link to the parent. Replacing an already recorded value requires a correction. For KTD3, keep list/detail HTML and navigation payloads request-bound and out of shared caches; reauthorize on refresh, retry, and photo GET.

```mermaid
flowchart TB
  UI[Polish workspace] --> S[FER server actions and scoped readers]
  Login[Existing recipe session] --> S
  S --> REC[Authorized immutable REC publication]
  S --> DB[(SQLite FER revisions and private photos)]
  DB --> P[Current or pinned dossier projection]
  P --> UI
  UI --> G[Authenticated photo GET]
  G --> S
```

```mermaid
flowchart TB
  A[Authorized current command] --> B{Same actor and request key already stored?}
  B -->|Same fingerprint| C[Return original receipt]
  B -->|Different fingerprint| D[Conflict with no write]
  B -->|New| E{Expected head and dependencies valid?}
  E -->|No| D
  E -->|Yes| F[Append revision and optional photo in one transaction]
  F -->|Committed| H[Return exact revision receipt]
  F -->|Not confirmed| I[Show unconfirmed save and retry with same key]
```

| Record | Stored identity and relationship | Readback |
|---|---|---|
| Batch context | First revision, opaque batch key, owner, REC publication ID and version key, frozen extract plus separately sourced context | No live recipe composition substitution |
| Fact | Revision with stable fact ID and provenance; stage, point, reported gap, starter entry or result/assessment | Latest or pinned projection; chronological display independent of write order |
| Correction | Revision with target fact, predecessor, author/time/reason and before/after | Original remains addressable, corrected view changes only after commit |
| Photo | Separate private row, bound to batch and introducing revision | Dereference by same-batch revision and current authorization, including old revisions |

### Repository Grounding

- `package.json` and `src/payload.config.ts` show the actual Next App Router, Payload 3.94.2 and SQLite stack. This takes precedence over stale migration-era stack wording in the entry guide. Configuration disables GraphQL and registers no FER/EVT or media collection.
- `src/app/(app)/page.tsx` hydrates a calculator query; `src/features/fermentation/fermentation.actions.ts` evaluates existing estimates, without a batch persistence path. `src/features/history/components/HistoryDashboard.tsx` renders `MOCK_HISTORY`, not an actual observation source.
- `src/collections/recipes.ts` creates immutable publication snapshots and filters baker reads to the `bakers` audience. `src/features/production-plans/access.ts` protects copied publication bodies as well as direct relationships. `src/features/b2b-orders/access.ts` shows the request-scoped transactional authority pattern. `src/db/sqlite.ts` implements `BEGIN IMMEDIATE` and closes dedicated commit/rollback connections. Use these patterns without reusing another domain's role or business rules.
- A shared EVT implementation was rejected because it needs unresolved DEC-002 design. An editable batch row would lose the original. The bounded private database photo path avoids the extra storage and failure coordination of a separate service; reassess only if the release owner's measured capacity or retention needs rule it out.

### External Gates and Risks

- **Start:** Repository owner reviews the bounded data/access threat model with the implementer per [TASK-ASS-001](../projects/engineering-assurance.md#task-ass-001). Internal/commercial data: recipe context, source readings, results and images. Person-linked data: authenticated actor IDs, attributed assessments, and possible people or identifiers in free text or pixels. Trust boundaries are session-to-service, submitted data-to-schema/decoder, revision-to-REC visibility, and database-to-isolated restore. Keep logs to safe correlation IDs and failure categories; no content bodies, source text, photo bytes, filenames, email or credentials.
- **Actual accounts/data — P0:** Release owner requires named access, recovery, privacy and release evidence ([ASS-002](../projects/engineering-assurance.md#task-ass-002), [ASS-003](../projects/engineering-assurance.md#task-ass-003), [ASS-005](../projects/engineering-assurance.md#task-ass-005), [ASS-006](../projects/engineering-assurance.md#task-ass-006)). Privacy owner/controller records purpose, legal basis, minimization, recipients, approved retention, access/export and deletion/anonymization including backups. Bake-only photos, no people or identifying material; strip metadata but do not claim this removes identifying pixels. Restrict photo collection until TASK-ASS-005 is satisfied for the actual deployment. Routine CRUD cannot erase audit history; approved lifecycle handling is a separate, controlled boundary and must be evidenced before use. Release owner checks actual CI/ruleset enforcement and records omissions, not just a green run.
- **Actual production observations — P1:** Even manual entry is subject to P1 when used as real production-event evidence. Operations/recovery owners verify FER-specific retry, concurrency, corrections, restart, backup and isolated restore plus a manual fallback trial; do not claim [ASS-004](../projects/engineering-assurance.md#task-ass-004) or DEC-002 completed by this local evidence. The baker/procedure owner supplies the scale and point of readiness before a qualified real assessment ([FER-JUDGMENT](../decisions.md#request-classification)); absence does not prevent synthetic implementation or descriptive recording. Actual own-batch assessments must exist before any later calibration claim, which FER-001 cannot make.
- **High-risk use — P2 only if applicable:** If a rollout proposes quality-control procedure, HACCP/traceability reliance or camera monitoring, stop and obtain the responsible domain person's decision and procedure-specific evidence ([ASS-008](../projects/engineering-assurance.md#task-ass-008), [food-safety control](../engineering-assurance.md#ass-food-safety)). No such use is delivered by this plan.

---

## Implementation Units

### U1. Define sourced inputs and historical projection

**Goal:** Give every entry a validated representation and one deterministic readback.

**Requirements:** R1–R5; F1–F3. **Dependencies:** None.

**Files:** Create `src/features/fermentation-observations/schema.ts`, `projection.ts` and `projection.test.ts` within that feature directory; use `src/features/recipes/schema.ts`, `src/features/recipes/precision.ts` and `src/features/production-plans/deadline.ts` as patterns.

**Approach:** Implement KTD1, KTD2 and KTD5 as pure domain code: strict command and stored schema variants; snapshot mapping; chronology and qualification; correction application and dependent reference validation. Keep server-side canonical decimals independent of Polish formatting.

**Test scenarios:**

- Covers [FER-AC-001](../specs/fermentation.md#fer-ac-001). Rye, hydration 80% of flour, salt 2% of flour, sourced 20% inoculum and dated feeding survive snapshot roundtrip. Bare 20% inoculum reads `Nieznana podstawa`, not a computed contribution. A dependent salt mass with more than three gram decimals is rejected without rounding.
- Covers [FER-AC-002](../specs/fermentation.md#fer-ac-002). Record 08:00–12:00 bulk, its 24/25°C dough points, a 09:00–10:00 reported gap, a proof stage and 20:00–06:00 retard with 4°C equipment reading. Preserve next-day date and 600 minutes on a non-DST night. Add ambient temperature and distinguish all locations.
- Reject reversed time, an end without start, an impossible local time, and an ambiguous fall-back time without one valid explicit offset. On a DST transition derive duration from instants. A late reading sorts by occurrence but retains its later recording time.
- Record pH 4.2 separately; blank pH remains absent. Acidity without method/unit is visibly unqualified. Keep optional humidity and sourced starter activity separate from temperature.
- Covers [FER-AC-003](../specs/fermentation.md#fer-ac-003). 240 minutes and 1→1.8 L give 0.8 L increase from 1 L. Missing assessment/photo stays missing; incompatible or absent volume does not yield a delta.
- Correct a temperature and inspect original and new pinned views. Shorten a stage past an existing attached reading and reject with that fact ID; pre-correction projection remains identical.
- Enter a start without an end, then append the first end against that stage. The pinned earlier view still has no end. Add an assessment to a previously unassessed result and keep the original version unassessed. A second ordinary append cannot replace either value.

**Verification:** Pure fixtures establish the stored/derived boundary independently of UI and Payload.

### U2. Persist batch history and enforce access

**Goal:** Persist and reopen authorized FER records without overwriting prior facts or leaking source data.

**Requirements:** R1–R5; F1–F3. **Dependencies:** U1.

**Files:** Create `src/collections/fermentation-observations.ts`, `src/features/fermentation-observations/access.ts`, `src/features/fermentation-observations/service.ts`, `src/tests/fermentation-observations.integration.test.ts`; update `src/payload.config.ts`, `payload-types.ts`, `src/collections/recipes.ts`, `src/migrations/index.ts`, and add generated FER migration and schema snapshot under `src/migrations/`.

**Approach:** Apply KTD1–3 with an additive schema and no backfill. Verify publication access at creation and on reads/replays. Keep actor references for attribution and add the existing account-deletion guard pattern so ordinary account deletion cannot silently orphan them; operative retention remains external. Select and validate stored rows before projection. Add the separate private photo collection schema in the same migration; U3 introduces image handling. Follow the repo's registered migration and isolated integration patterns, not automatic push as deployment evidence.

**Test scenarios:**

- Create from REC v1 as a baker. Change source ingredients/draft and publish v2. Both pinned and current FER still show v1 facts and sourced bases. Draft IDs and inaccessible publications cannot start a dossier.
- Owner baker can create, append and correct; another baker cannot enumerate or open the record or submit a correction. Admin reads but cannot write; editor and anonymous cannot read/write. Revoke the owner's role or REC source access and verify list, pinned read and receipt replay reveal no content. Exercise actual Local API collection access and hooks as well as service guards.
- Covers the history/access slice of FER-AC-007. Tampered actor or arbitrary replacement of an existing assessment is refused. A legitimate correction appends old/new evidence, a stale correction fails, and both original and corrected versions remain independently readable.
- Two saves against one head result in at most one new revision. Repeat an already-committed request after simulated lost response and get its original receipt, including after a later append. Reuse its key with different values and get a conflict. An injected write failure leaves no revision or receipt.
- An unknown anchor, anchor from another batch, or corrupt payload/chain never yields latest or a misleading empty dossier. Bulk and single normal delete/update are denied; linked-account deletion does not orphan history.

**Verification:** Isolated file-backed integration proves access, migration and transaction behavior, not just mocked actions.

### U3. Save and serve private crumb photos

**Goal:** Attach one photo to the result and retrieve it only through the same batch authority.

**Requirements:** R4–R6; F2–F3. **Dependencies:** U2.

**Files:** Create `src/features/fermentation-observations/photo.ts`, `src/features/fermentation-observations/photo.test.ts`, `src/app/(app)/fermentation-observations/[batchKey]/photos/[photoId]/route.ts`; extend `src/features/fermentation-observations/service.ts` and `src/tests/fermentation-observations.integration.test.ts`; update `package.json` and `package-lock.json` for the direct decoder dependency.

**Approach:** Apply KTD4. Use the existing authenticated server action transport for multipart submit, with the feature cap independent of the global cap. Compare retry identity using the original input digest, not a changing digest from a later encoder version. Validated bytes and newly referenced revision share one commit. A later legal retention action must be able to suppress or remove the photo without falsifying the original observation; unavailable bytes read as unavailable, not as evidence that no image was ever attached.

**Test scenarios:**

- Attach a synthetic still photo with orientation and sample metadata. Authorized readback shows the normalized image, not its original metadata; no bytes leak in normal dossier DTOs. Read both images after a correction replaces the effective image.
- Reject corrupt images, unsupported/non-still formats and input/output or dimension limit violations before any result/image row is written. Correct the file selection or explicitly resubmit without a photo to save a text-only result.
- Simulate failure after one row insertion and assert rollback of both. Retry the same successful upload without duplicating photo or revision; changing the submitted bytes under the same key conflicts.
- Other batch/actor, denied publication or missing session cannot read the photo, even with its ID. Exact authorized bytes have private no-store headers and never appear via generic CRUD or an optimizer.

**Verification:** Decoder tests plus a real SQLite atomicity check and authenticated HTTP evidence in U5.

### U4. Build Polish capture and readback

**Goal:** Make manual capture, correction and pinned history usable on a bakery tablet.

**Requirements:** R1–R6; F1–F3. **Dependencies:** U2, U3.

**Files:** Create `src/app/(app)/fermentation-observations/page.tsx`, `src/app/(app)/fermentation-observations/[batchKey]/page.tsx`, `src/features/fermentation-observations/observation.actions.ts`, `src/features/fermentation-observations/observation.actions.test.ts`, and `BatchWorkspace.tsx`, `BatchWorkspace.module.css`, `BatchWorkspace.test.tsx` under `src/features/fermentation-observations/components/`. Update `src/components/Header/index.tsx`. Follow `src/app/(app)/production-plans/[planKey]/page.tsx` and reuse `src/components/PageLayout/index.tsx` and `src/components/InputField/index.tsx`.

**Approach:** Link `Obserwacje fermentacji`; list batches and authorized publication options, link exact read-only `?revision=<record-id>` views, and put reasoned correction only in the current owner view. Use labeled sections for context, stages/readings, result and change history. Render a point/gap list, not a connected chart. Show `Czas pomiaru`, `Zapisano`, `Brak pomiaru`, `Brak oceny` and qualification labels. Use local draft state, explicit save, pending guards and targeted refresh after a receipt. Keep the same input/key after ambiguous timeout and show `Nie potwierdzono zapisu`; on stale conflict refetch the head and require user review, never auto-apply the edit. Keep existing CSS tokens, mobile-first modules, keyboard/focus behavior and unique field IDs. Reauthorize in the action and enforce absence of edit controls on pinned and administrator views.

**Test scenarios:**

- Create context, save a stage and temperature without optional fields, and reopen it in Polish. Show 24/25°C dough vs 4°C device, the reported gap, and next-day date. Enter `4,2` pH and read it separately without silently coercing blank to zero.
- A result shows `0,8 l` with starting volume, assessment author/time or `Brak oceny`, and an optional accessible image. A pinned view has no edits; direct links never substitute the current version for the requested one.
- Check field errors and focus, empty vs unavailable vs denied, unconfirmed retry with same key, stale reload retaining unsaved input, and successful receipt/access revocation requiring fresh server state. Missing sessions and wrong roles cannot invoke write actions.

**Verification:** Component and action checks plus phone/tablet/desktop browser review in U5.

### U5. Prove the built flow and restore boundary

**Goal:** Establish repeatable synthetic evidence without claiming actual-data approval.

**Requirements:** R1–R6; F1–F3. **Dependencies:** U1–U4.

**Files:** Create `scripts/fermentation-observations-smoke.ts`, `src/tests/fixtures/fermentation-observations-smoke.ts`, `docs/architecture/fermentation-observations.md` and `docs/verification/fermentation-observations.md`; update `package.json`, `docs/index.md` and only the task-owned evidence/state in `docs/projects/fermentation.md` once supported by results. Model the isolated built-server test and independent restore on `scripts/production-plans-smoke.ts`.

**Approach:** Use cookie-authenticated actions, actual pages, direct collection denial and private photo readback on an explicitly owned disposable SQLite server. Document target guard, operational rollback, verification evidence and manual fallback. For restore, capture a consistent database image (includes photo rows) and required configuration, then open a separately isolated target in a fresh process. Owners set backup frequency, RPO/RTO and retention after operational review. Do not auto-run destructive rollback against the live database; verify migration/rollback on a copy and retain a tested restore path.

**Test scenarios:**

- Built server: owner logs in and records/reopens a synthetic overnight dossier, including explicit gap, photo, assessment and a corrected reading. Verify stale/changed retry denials, exact replay, foreign resource and role denials, and unchanged calculator/demo behavior.
- After the owner opens list, pinned history and image, fetch those same URLs in a separate unauthorized session. No shared or prefetched response exposes the owner's payload.
- Abort or lose a response, restart, retry the same command, and verify one receipt. Restore elsewhere with a fresh process and verify REC pin, original and corrected versions, actor/occurrence and recording clocks, image digest and denial matrix. Refuse an ambiguous/non-test target before mutation.
- On phone, production tablet and desktop, exercise the capture form and pinned history with keyboard, zoom, reduced motion and focus. Check pending and permission failures, gap/readback labels and photo accessibility against the [design system](../design-system.md#ui-accessibility).

**Verification:** Record exact SHA, environment, commands, results, omissions and isolated target class; record actual browser and restore outcomes separately from the plan and the release approvals.

---

## Verification Contract

Later execution uses the lockfile and repository Node version. Expected checks are `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:integration`, `npm run build`, `npm run security`, the proposed `npm run test:fermentation:production`, and the U5 browser and restore checks. Exercise recipe publication/access and existing calculator/history regressions. Use synthetic fixtures and sanitized output only. `docs/verification/fermentation-observations.md` must link FER-AC-001–003 and the scoped FER-AC-007 access/history proof to actual checks and results. Separate any unexecuted or external checks from passes.

---

## Definition of Done

- U1–U5 evidence demonstrates manual sourced save, exact reopen and immutable correction, explicit incomplete inputs, defense across every exposed route and a private, independently restored photo/history.
- Task and evidence docs reflect checks actually performed. Polish screens meet applicable design-system checks. Remove unused experimental code, files and fixtures from the implementation diff.
- Synthetic delivery and real-data release are separate decisions. The External Gates and Risks section governs real use. No plan, fixture or code result claims that a model, HACCP approval, shared EVT stream or external release gate has been delivered.
