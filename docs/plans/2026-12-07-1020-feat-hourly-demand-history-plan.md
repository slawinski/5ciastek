---
title: Hourly Demand History - Plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Hourly Demand History - Plan

## Goal Capsule

- **Objective:** An authorized analyst can audit what sold, when stock ran out, and which inputs were known when, without mistaking missing observations for zero or observed sales for demand.
- **Means:** A read-only local workspace with per-run server authorization (KTD1) and one versioned hourly file (KTD2).
- **Authority:** [TASK-DEM-001](../projects/demand.md#task-dem-001) defines delivery scope; [DEM-REQ-001](../specs/demand.md#dem-req-001) and [DEM-AC-001](../specs/demand.md#dem-ac-001) own behavior and acceptance. Target baseline: `feat/demand-history` at `dcb090d`.
- **Execution:** U1 → U2 → U3, suitable for inline execution after authorization. Stop at synthetic evidence; the release owner and assurance reviewer own real-account and real-data approval.

---

## Product Contract

### Summary

Add a Polish-language `Historia sprzedaży i dostępności` workspace for inspecting one independent hourly snapshot by exact SKU, local date range and zone.

### Problem Frame

A sale line does not tell the analyst whether anyone could buy later that hour. A missing sale or availability observation can look like zero, and a weather record can look contemporaneous even if it arrived the next day.

### Requirements

**History and evidence**

- R1. Select one externally supplied, versioned hourly source and show the exact stable SKU and local date interval in its declared zone, including DST gaps and repeated hours (DEM-REQ-001).
- R2. Keep observed sales and downtime separate and distinguish explicit zero from unknown for each. Identify censored and uncensored hours without reporting sales as demand or inventing lost sales (DEM-REQ-001 / DEM-AC-001).
- R3. Expose supplied feature values, their raw meaning, provenance and first-known availability. Show missing values or availability explicitly; do not infer availability from observation time (DEM-REQ-001).

**Access and feedback**

- R4. Only an authorized actor can open the workspace and run processing through it. Keep a valid empty result, file/read/validation failure, and access denial distinct (TASK-DEM-001 proof).
- R5. Use Polish UI and the existing [design and accessibility contract](../design-system.md#ui-accessibility). Prove the slice with synthetic data only.

### Acceptance Examples

- AE1. **Covers R1–R3 / DEM-AC-001.** For SKU `A`, an observed 20 pieces before 10:00 and stockout throughout 10:00–12:00 yield 20 observed pieces and 120 confirmed unavailable minutes in the shown selection. Missing weather is shown as missing. No demand estimate or lost-sales zero appears.

### Scope Boundaries

- No demand model, baseline or recommendation (TASK-DEM-002 onward), cost/returns reconciliation, inventory inference, export, automatic ingestion, or new role system.
- No admission or saved result: the external snapshot is the replay input. A newer source revision must be loaded explicitly. No OPS changes, recipe mapping or actual-data approval.

---

## Planning Contract

### Assumptions

For this bounded proof, map the analyst to the existing `administrator` role as OPS does. One file represents one location and one zone, with local dates from 2000 through 2099 and selectable ranges up to 31 inclusive days. Start with `Europe/Warsaw` and `UTC`; reject unsupported zones explicitly. These are v1 scope limits, not quality thresholds or claims about a future producer.

### Key Technical Decisions

- KTD1. **Authorize each run; analyze in browser memory.** The server page and a no-payload processing action share a DEM role guard backed by current Payload request authentication. Each explicit `Przygotuj szereg` gets a new server verdict; only success for the current attempt may start reading bytes. Never reuse a verdict or send file bytes, metadata, SKU, dates or results to the server. An auth-service exception fails closed as authorization-check failure, not denial or source-empty. The guard protects the app workflow, not files already on a user's device. No DEM Local API reads/writes, collection, migration, storage, cache or telemetry; no DEM recovery beyond reselecting the original snapshot. This is narrower than a server upload or OPS admission and satisfies the task's audit requirement without a saved result.
- KTD2. **Strict UTF-8 hourly JSON.** Cap at 1 MiB before decoding and 5,000 rows. Require `schemaVersion` equal to the string `dem-hourly/v1`, plus `sourceId`, `sourceVersion` (immutable producer revision), `locationId`, `zone`, and `rows`. Each row has exact case-sensitive `sku`, stable `recordId`, offset-qualified local `hourStart` (`YYYY-MM-DDTHH:00:00±HH:mm`), `soldPieces` (gross, nonnegative safe integer or null), `stockoutMinutes` (integer 0–60 or null), `wastePieces` (nonnegative safe integer or null), and `features`. A non-null count/minute value is a producer observation for the entire applicable hour; zero downtime asserts it was covered and not out of stock, not that a closed or unobserved hour had stock. Partial or unqualified coverage is null. Keep waste separate; returns/refunds do not change gross observations or certify availability. Reject unknown schema versions/fields, malformed bytes/rows, duplicate record IDs or duplicate `(sku, instant)` even if identical, impossible time/offset, unsafe sums and bounds as whole-file failures, not partial output. Use bounded nonblank identifiers (128 chars, no leading/trailing whitespace or controls). This is not [OPS CSVv1](../formats/kopiec-sales-csv-v1.md): that format has priced gross sale lines but no hourly coverage, downtime or feature metadata.
- KTD3. **Keep features raw and time-qualified.** The optional entries in the required `features` object are `weekday`, `season`, `holiday`, `weather`, `promotion`, `localEvent`. Each present entry carries an uncoerced JSON scalar or null (`rawValue`), nonblank `sourceRef` (provider and record/version reference), and `firstKnownAt` (offset-qualified RFC 3339 instant or null; no fallback to midnight, observation or load time). Use ISO civil dates/offsets with real calendar validation and compare instants; source timestamps need not be in the plant zone. Bound feature strings and references to 256 characters and render as plain text, never as links or HTML. Preserve raw timestamp and value, including false and zero. Show `Brak cechy` for absent/null value and `Nieznany moment dostępności` when an observed value's availability is unknown. Show supplied first-known time even if after the bucket; make no forecast-eligibility claim. Inherit sales/downtime/waste provenance from the envelope and `recordId`.
- KTD4. **Filter by exact keys, qualify independently.** Require exact SKU and zone equality with the source. Validate both civil dates, then derive `[local start midnight, midnight after inclusive end)` and step by elapsed UTC hours; round-trip each supplied local time and offset in the declared zone. Order by instant and label local time with offset. No matches in a fully validated file means `Brak danych dla wybranego SKU i okresu`; a nonempty selection fills unmatched hours as missing, not as observed zero. For each bucket: positive known downtime → `Ocenzurowana` even with unknown sales; known zero downtime plus known sales → `Nieocenzurowana`; otherwise → `Brak danych do kwalifikacji`. Show missing sales and downtime independently of this label and do not infer genuine demand even for uncensored hours. Totals sum known values only, show observed/expected coverage per metric, and show unknown instead of zero when nothing is known.

### High-Level Technical Design

```mermaid
flowchart LR
    Session[Current session] --> Guard[DEM server guard]
    Guard --> Page[Protected page shell]
    Guard --> Gate[Per-run authorization verdict]
    Gate --> Reader[Browser file reader]
    File[Independent snapshot] --> Reader
    Reader --> Series[Validation and hourly projection]
    Series --> View[Polish audit view]
```

- **Run:** idle → authorizing → reading → result or empty. Denial and unavailable auth stop before reading; unreadable or invalid source stops before projection. A selection change, clear or unmount invalidates any pending run and removes prior results; retry requires a fresh verdict.
- **Qualification:** validate envelope and rows → intersect SKU and civil interval → build instant-keyed buckets → classify coverage and display source facts. Source absence, no match and a missing bucket are different states.

### Risks and Dependencies

Production sales data could be commercially sensitive; this proof uses only fictional data and disposable actors. Real use requires a supplier sample and documented mapping for stable SKU/location, gross pieces and explicit availability coverage, zone/DST, feature provenance and first-known time, and version/revision semantics. The release owner must evidence the compatible independent source or applicable OPS prerequisite, source permissions and [TASK-ASS-005](../projects/engineering-assurance.md#task-ass-005) review plus applicable [P0 controls](../engineering-assurance.md#poziomy-wdrożenia). Neither fixture labels nor the local file guard attest source approval. No implementation gate on OPS, DEC-001 or DEC-002 for this slice. Semantic inputs: [SAL-REQ-001 / SAL-REQ-004](../specs/sales-returns.md#sal-req-001) and [STK-REQ-002](../specs/stock-inventory.md#stk-req-002).

---

## Implementation Units

### U1. Source profile and hourly series

- **Goal:** Produce a deterministic audit series from one validated snapshot. **Requirements:** R1–R3, AE1. **Dependencies:** none.
- **Files:** New `src/features/demand-history/schema.ts`, `series.ts` and `series.test.ts` in that feature; standalone `docs/examples/dem-hourly-v1.json` and `docs/formats/dem-hourly-v1.md`.
- **Approach:** Implement KTD2–KTD4 as pure validation/projection. Version the written mapping and supply the fixture as a file selected by the analyst, not auto-loaded or bundled into the app. Follow the strict source validation in `src/features/operational-balances/csv.ts` and offset round-trip pattern in `src/features/workforce/time.ts` without adding a cross-feature dependency.
- **Test scenarios:**
  - Covers AE1. Load a fictional `A` series with 20 pieces at 09:00 and two 60-minute stockout buckets. Explicitly record zero sales in one stockout hour and leave sales unknown in the other. Expect 20 known pieces, 120 known minutes, both hours censored, incomplete sales coverage and missing weather.
  - Add an observed `0/0` hour, `null/0`, `0/null`, and an absent hour. Expect uncensored only for `0/0`; the other three are unqualified with separate missing cells.
  - Include `A1`, `a`, rows outside the civil interval and one exactly at the exclusive next midnight. They do not contribute to `A`. Valid empty rows or no exact match gives empty, not failure; a mismatched valid zone gives a selection error.
  - Warsaw 2026-03-29 yields 23 buckets with no 02:00; 2026-10-25 yields 25 with two distinct 02:00 offsets in instant order. Wrong offsets and nonexistent local rows fail. A UTC day has 24 buckets.
  - Preserve observed weather supplied with a next-day first-known instant, false promotion, zero numeric feature, and a value with unknown first-known time. Do not copy the bucket timestamp into any missing availability.
  - Reject bad bytes/schema, an invalid or reversed date selection, duplicate identities, over-limit input and unsafe sums without partial output.
- **Verification:** Fixture, format and pure tests agree about all units, bounds, keys and missingness.

### U2. Authenticated read and processing boundary

- **Goal:** Fail closed on page and processing entry. **Requirements:** R4–R5. **Dependencies:** U1 for end-to-end fixture proof.
- **Files:** New `src/app/(app)/demand-history/page.tsx`, `src/features/demand-history/access.ts`, `src/features/demand-history/processing.actions.ts`, `src/features/demand-history/processing.actions.test.ts`; new `scripts/demand-history-smoke.ts` and corresponding `test:demand:production` script in `package.json`.
- **Approach:** Apply KTD1 using `src/features/operational-balances/metadata.actions.ts` and `access.ts` as the auth pattern, not the admission action. Reuse `/recipes` login. Keep denial and auth failure at the page boundary as well as the action. Follow `scripts/operational-balances-smoke.ts` for an isolated built-server session, without its persistent receipt paths.
- **Test scenarios:**
  - Built page shows controls to a disposable administrator and no workspace data or controls to anonymous/non-admin actors. Direct processing independently allows the administrator and denies both other actors.
  - An administrator opens the workspace, loses the session, then submits; authorization denies and the file reader never starts (integrate with U3). An infrastructure exception returns check failure, not permission denial or source error.
- **Verification:** Built route/action use current session on every attempt. No DEM persistence/API surface or protected source in static assets.

### U3. Polish audit workspace and proof

- **Goal:** A usable screen that explains what the source measures and what it does not. **Requirements:** R1–R5, AE1. **Dependencies:** U1, U2.
- **Files:** New `src/features/demand-history/components/DemandHistoryWorkspace.tsx`, colocated `DemandHistoryWorkspace.module.css` and `DemandHistoryWorkspace.test.tsx`; modify `src/components/Header/index.tsx` and `src/tests/navigation-modal.test.tsx`. New evidence note `docs/verification/demand-history.md` after execution.
- **Approach:** Match `PageLayout`, `InputField`, `Button` and the local-file/status/table patterns in `SalesCsvPreview.tsx`, not its history/admission UI. Put the file, exact SKU, inclusive dates and zone in one focused filter card with one primary action and a `Wyczyść` control. Explain which file format to select before submission; with no file, prompt for one without starting authorization or reading. Disable duplicate submits while pending, but keep clear available. Show selected scope and validated snapshot identifiers on both result and empty states so the analyst can tell what was checked. On success, follow them with observed totals, coverage and a chronological, captioned table with text status labels, local offset and expandable evidence details. Use short contextual Polish messages for idle, pending, invalid selection, unreadable/invalid source, empty, denial and auth failure. Keep the table in a labelled keyboard-scrollable region and avoid page overflow. Reuse tokens, hard shadows and CSS Modules; keep focus visible, errors announced and controls comfortably touchable. Use a run-generation check as in OPS so late auth/file responses cannot repopulate cleared or changed selections.
- **Test scenarios:**
  - Submit the AE1 fixture and inspect a row: values, units, qualification, source version/row reference and first-known time or missing label are accessible as text. Both Warsaw 02:00 rows show different offsets.
  - No file prompts for selection without authorization. Valid empty retains the checked scope and snapshot identity; rejected file read, rejected schema, invalid selection, denial and auth-service failure show distinct outcomes with no stale result. Retry after a correctable failure uses fresh authorization.
  - Clear or change filters while authorization or file read is pending; a late response never applies. Denied auth never reads the file. In a built browser, confirm the authorization request carries no source or selection data and reload does not restore the result.
- **Verification:** Compare phone, tablet and desktop against the existing OPS visual language. Exercise keyboard/focus, zoom, touch targets, contrast and reduced motion. Check the header link and login return path.

---

## Verification Contract

- On implementation, run focused DEM and navigation coverage via `npm run test`; run `npm run lint`, `npm run typecheck`, `npm run test:integration`, `npm run security`, then `npm run build` and the planned `npm run test:demand:production` on disposable local accounts/data. Record pass, fail or skip with reason; a component mock is not built authorization evidence.
- Record built-browser proof of AE1, DST disambiguation, no stale result, network/local-memory boundary, and the accessibility matrix from U3. Record only synthetic receipts; keep secrets out of logs and screenshots.

---

## Definition of Done

The three units prove DEM-REQ-001 / DEM-AC-001 and the task's invalid-period, permission and source-failure cases. The evidence note records the revision, date, exact outcomes, skipped checks and open release gates under the [common evidence contract](../projects/README.md#common-evidence). Remove abandoned code and test artifacts. Do not claim real-data approval or any DEM-002 behavior.
