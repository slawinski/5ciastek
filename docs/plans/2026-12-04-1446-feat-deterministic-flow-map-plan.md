---
title: Deterministic Flow Map - Plan
type: feat
date: 2026-12-04
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-task-and-capability-spec
execution: code
---

# Deterministic Flow Map - Plan

## Goal Capsule

- **Objective:** Demonstrator potrafi odtworzyć przykładową produkcję chleba, wyjaśnić oczekiwanie i straty oraz przekazać identyczny przebieg drugiej osobie przez plik JSON.
- **Means:** Isolated fixture playback, a normalized projection and native SVG with an equivalent accessible list (KTD1–KTD6).
- **Authority:** `docs/product-plan.md` → `docs/projects/flow-map.md#task-map-001` → `docs/specs/flow-map-demo.md` and cited shared owners → `docs/decisions.md`, `docs/engineering-assurance.md`, `docs/design-system.md`. This plan does not amend capability semantics or task state.
- **Execution profile:** Entire connected TASK-MAP-001, behavior-proof-first. Baseline `2ba361e59a5a399face334c9ab3e00b397c01723`, branch `feat/deterministic-flow-map`. This artifact authorizes no implementation or shipping in its planning session; a later executor needs separate implementation authority.
- **Stop conditions:** Stop for a need to read/write actual production data, settle persistent EVT ordering, invent a production rule, or expand beyond the bounded demo. Missing runtime proof prevents completion, not initial implementation of planned additions.
- **Completion owner:** Implementer supplies U1–U7 receipts; repository owner reviews release evidence. No actual-data approval is implied.

---

## Product Contract

### Summary

Całe TASK-MAP-001 obejmuje scenariusze A/B/C/D, odtwarzanie i wymianę JSON oraz jedną mapę i równoważną listę. Geometria służy wyłącznie prezentacji; demonstracja nie wymaga backendu zdarzeń rzeczywistych.

### Problem Frame

Piekarz i właściciel potrzebują czytelnego przykładu zależności procesu, wspólnego pieca i strat. Sama animacja nie pozwala odróżnić potwierdzonego transferu od trwającej fermentacji ani uzasadnić ilości i nakładu pracy.

### Requirements

These are traceability bindings, not a second specification. Polish behavior remains owned by the qualified canonical IDs below.

**Fixtures and playback**

- R1. Demonstrator wybiera A/B/C/D i seed albo otwiera kompletny wersjonowany JSON, uzyskując ten sam uporządkowany przebieg. Governs implementation of MAP-REQ-001/004, MAP-AC-001/004; synthetic isolation follows SCN-REQ-001 and EVT-REQ-007.
- R2. Uruchomienie, pauza, pojedynczy krok, restart oraz 1×/60× zmieniają wyłącznie odtwarzanie, nie czasy i wyniki domenowe. MAP-REQ-002, MAP-AC-002.
- R3. Równoważne dane manual/simulation dają po normalizacji te same stany, bilans i osobominuty. MAP-REQ-003/016, MAP-AC-003; EVT-REQ-001/009, PRC-REQ-001–005/007, STK-REQ-001, ECO-REQ-001.

**Presentation and integrity**

- R4. Dwa deterministyczne szablony obsługują wymagany graf, zachowując pozycje i krawędzie podczas zmian stanu. MAP-REQ-005/006, MAP-AC-005/006.
- R5. Jedna mapa i alternatywna lista pokazują tę samą projekcję, kwalifikację braków, partie, jednostki i rzeczywiście zadeklarowaną obsadę. MAP-REQ-007/014/016, MAP-AC-007/013.
- R6. Ruch odpowiada tylko potwierdzonym transferom danych testowych; pasywność i bezczynność go nie tworzą. MAP-REQ-008, MAP-AC-008.
- R7. Zoom, pan, dopasowanie, szczegóły, droga i filtry partii/produktu/zmiany są dostępne bez edycji domeny. MAP-REQ-009/010, MAP-AC-006/007/009.
- R8. Klawiatura, widoczny focus, telefon/tablet/desktop, powiększenie, zatrzymanie ruchu i reduced motion zachowują informację. MAP-REQ-010, MAP-AC-009; `docs/design-system.md#ui-accessibility`.
- R9. Źródło SYMULACJA, wersja/czas projekcji, czas ostatniego zdarzenia i odrębne potwierdzenie odczytu pozostają widoczne. MAP-REQ-011/017, MAP-AC-010/015 apply within the synthetic-only boundary; no protected-source access is introduced.

### Acceptance Examples

| Example | Required observable result | Trace |
|---|---|---|
| A | Surowce → mieszanie → autoliza → fermentacja → dzielenie → formowanie → garowanie → piec → chłodzenie → sklep; wszystkie czasy przykładowe | MAP-AC-004 |
| B | Dwie partie po 12 szt., różne początki, wspólny piec 20 szt., jawne oczekiwanie drugiego wsadu; brak pojemności daje niezweryfikowane ograniczenie | MAP-AC-004; PRC-AC-003 |
| C | 20 kg wejścia, strata 0,5 kg, 19,5 kg pozostałości; droga odpadu i przyczyna bez podwójnego odjęcia straty | MAP-AC-004/008; STK-AC-003 |
| D | Przy braku obsady pasywny etap nadal trwa, a gotowa praca aktywna czeka | MAP-AC-004; PRC-AC-001/006 |
| Shared work | 30 min jednej wspólnej pracy, jawny podział 50/50 → 15+15 osobominut; bez podziału koszt nieuzgodniony | MAP-AC-003/013; ECO-REQ-001 |
| Geometry fixture | 8+ etapów, 2 korzenie surowców, złączenie, rozgałęzienie sklep/odpad, 2 równoległe partie i wiele rzędów/stref | MAP-AC-005 |

### Scope Boundaries

Only synthetic, in-memory read-only demonstration and user-initiated local file exchange. No real identifiers, recipe fetch, accounts, API writes, persistent EVT, database collections/migrations, recorder, solver, new production engine, physical routes, drag-and-drop, floor-plan editor, saved positions, telemetry, employee identities or financial dashboard.

#### Deferred to Follow-Up Work

TASK-MAP-002 owns actual source authorization/freshness/reconnection and applicable MAP-REQ-012/013/015 clauses. TASK-MAP-003 owns persistent historical REPLAY. Neither is a prerequisite here. No B2B smoke freshness repair, global stack-document cleanup or general component-library expansion is included.

Considered and not built: graph library (bounded geometry needs no editor), web worker (bounded import/projector first), server upload/parser (no server consumer), additional auth gate (no protected data), localStorage autosave (JSON already provides explicit recovery), automatic retries/rescheduling (would conceal invalid input or alter facts). Reconsider only if measured bounds or a separately authorized consumer require them.

---

## Planning Contract

### Grounding and Conflicts

Installed manifest: Next 16.4.6, React 19.3.1, Payload 3.94.2, Zod ^4.1.13, XState ^5.24.0, @xstate/react ^6.0.0. Keep these and CSS Modules; no stack migration. `AGENTS.md` has stale TanStack runtime guidance; `docs/index.md`, `package.json` and `docs/architecture/mvp-zero.md` establish the implemented stack.

`docs/decisions.md#dec-001` is ACCEPTED although MAP/index/style prose still calls it open. Use the accepted 0.001 g mass rule and existing exact arithmetic; this demo does not reopen it. DEC-002 remains OPEN for persistent streams, not fixture-local order. No user-authored technical choice is marked session-settled. The preference for native SVG was a directive, tested against bounded layout, accessibility and performance requirements below, not a previously approved architecture.

Single-pass source trace: `(app)/layout.tsx` provides shell/navigation without an authentication gate. `Header/index.tsx` links public calculators alongside protected workspaces; each protected feature owns its access. `SalesCsvPreview.tsx` demonstrates bounded local UTF-8 reads and async-generation invalidation, but its admission action must not be copied. No `src/features/production-records/` module exists; EVT projection is a planned addition, not an installed API.

Shared APIs inspected:

| Existing file / API | Use or deliberate boundary |
|---|---|
| `src/features/investment-scenarios/values.ts`: evidence/quantity/conversion schemas, `known` | Reuse qualified values and canonical g/piece validation after MAP raw-unit normalization (KTD7); retain input kg for display/export. Its raw kg schema allows only three decimals, and general `keySchema` is too permissive for MAP IDs; neither is the public MAP input contract. |
| `src/features/stock-inventory/quantity.ts`: `convertQuantity`, `quantityUnits`, `quantityText` | Reuse exact conversion and quantity arithmetic. g/kg is dimensional normalization, not yield; kg→piece requires explicit sourced conversion. |
| `src/features/stock-inventory/evaluate.ts`: `evaluateStock` | Existing lot/period/admission evaluator, not an EVT node projector. Do not fabricate saleability/expiry to feed it. Use quantity primitives for local transfer balances; retain lineage and test STK conservation directly. |
| `src/features/process-execution/evaluate.ts`: `evaluateProcess` | Schedules supplied hypothetical operations and may delay starts. Do not use it to replay or silently reschedule authored event times. Replay derives intervals and verifies declared constraints under PRC, not a second scheduler. |
| `src/features/economics-investment/evaluate.ts`: `evaluateEconomics` | Whole investment calculation is inappropriate here. Extract only its exact pool-allocation arithmetic into a shared helper, retain existing evaluator behavior and add parity tests. |
| `src/features/investment-scenarios/scenarioMachine.ts`; `src/features/bake-a-long/bakeAlongMachine.ts` | Feature-local XState and typed context are patterns; neither implements deterministic playback. |

### Key Technical Decisions

- KTD1. **Public synthetic route `/flow-map`.** Thin server page in the existing app shell delegates to a feature-local client workspace. Demonstrator, baker and owner need no account for sample-only data. No Payload import, auth request, Query fetch, server action or upload endpoint; protected data/API permissions remain unchanged. This satisfies R9 without inventing administrator-only demo access.
- KTD2. **Versioned fixture contract and pure replay adapter.** `schemaVersion=1` contains topology/version, batches/parts, product/recipe snapshot labels, resources/availability, operation intentions/constraints, optional shared-work allocations, fixed start/end/zone, generator version/seed and the complete ordered event array. Export includes materialized events, so import needs no generator. Public fixtures require `source=simulation` and `sim:map:` IDs for every identity/reference, including embedded recipe/actor IDs. The test-only manual counterpart stays synthetic and never enters a production registry. Implement the eight exercised types: seven listed in MAP Data and authority plus `worker_count_changed`. No correction editor or corrected fixture is exercised in v1; reject `event_corrected` explicitly as unsupported rather than silently ignoring it. Adding correction-bearing fixtures requires the full EVT-REQ-002 dependency-validation contract, not a patch shortcut.
- KTD3. **Chronology is fixture-local, explicit and validated.** Array order is ascending `occurredAt`, with strictly increasing unique positive `sequence` across this fixture; equal occurrence instants use sequence. Reject inconsistent order rather than sorting it on import. `recordedAt` remains a separate valid instant, including later entry, and never controls replay. This is not a global/per-batch persistent stream policy. Replay takes an immutable validated prefix plus virtual `asOf`; no wall clock, random calls or geometry enter domain results. Repeated reads reconstruct balances without applying transfers twice.
- KTD4. **Feature-local XState 5 playback, pure clock arithmetic.** Own ready/playing/paused/ended states, cursor, virtual time, speed and load generation outside render components. A monotonic elapsed-clock adapter drives virtual time; consume every due event in order, never one event per animation frame. Speed changes settle elapsed time at the old rate before rebasing; pause settles then freezes. Step while paused/ready advances exactly one event even at tied timestamps and moves virtual time to its occurrence. Step is disabled while playing/ended or when no next event exists. With an exhausted cursor before the declared end, Play can advance the remaining passive tail without fabricating an event. Restart resets to the fixture's fixed beginning with cursor zero. Valid scenario/seed/import replacement cancels old timers, starts ready and clears old visual cues; stale async reads cannot replace newer choices. End means last event consumed and declared end reached, preserving passive tails. Motion settings never alter this machine.
- KTD5. **Native SVG is the only graph renderer.** Pure geometry consumes topology/layout version and template, returning node rectangles, directed orthogonal edge paths and bounds. Two fixed templates (`rows-v1`, `columns-v1`) use stable topological ranks, explicit zone order and ID tie-breaking, with deterministic row/column wrapping and separate edge lanes. Imported topology is a bounded DAG; reject dangling edges, self-loops and cycles. Cache on structural content/version/template, not projection or filters. This handles required roots/joins/branches without an editor dependency; no surviving costly mechanism fork warrants a bake-off.
- KTD6. **One selector feeds diagram, list, details and aggregates.** Use per-batch/per-activity facts; keep aggregate node status and detailed reasons together. Start/completion update activities only; position/quantity changes only on explicit movement, occupancy only on reservation/release. Missing quantity, capacity, remaining duration, unique people, measurement window or allocation stays qualified, never default zero. Mass, pieces, WIP batch count, declared operation staffing and allocated person-minutes are separate values. No kg/h or exact cost is inferred. A loss moves material into the waste sink exactly once for accounting; its displayed waste route references the loss event, not a second debit. Mere topology edges and activity changes cannot create movement cues.
- KTD7. **Strict local JSON trust boundary.** Check UTF-8 bytes before parsing (1 MiB), fixed schema depth (maximum 16), at most 64 nodes/128 edges/16 batches/5000 events and a 31-day fixture interval. Bound labels to 2000 characters and IDs to 120 ASCII characters under `sim:map:`; seed is a uint32 and generator/template/schema versions are allowlisted. Strict objects/discriminated payloads reject unknown fields, prototype keys (`__proto__`, `prototype`, `constructor`), nonfinite/unsafe numbers, invalid offsets, duplicate IDs/sequences, dangling references and invalid activity/resource/quantity histories. Transfer quantities are positive, workers nonnegative integers, pieces integral, mass respects DEC-001, times/allocations/units are consistent. Use safe parsing and Map-based indexes; never evaluate code, merge input into prototypes, render HTML or trust imported status/geometry/projection as authority. Validate the entire candidate before replacing active playback; errors are Polish, path-qualified and preserve the prior valid run. Race tokens and object-URL cleanup follow the local-file pattern, without admission.

For KTD7 mass input, accept at most three decimals in g or six in kg, normalize exactly into g, then apply the shared canonical g/piece schema. Reject finer precision instead of silently rounding. Preserve raw unit/value for export and display; do not broaden the shared investment input schema.

### Projection Semantics

EVT/PRC/STK/ECO remain semantic owners (R3/R5/R6). The new adapter only reconstructs their bounded synthetic facts:

- `batch_created` establishes a batch with explicit opening quantities/location/lineage or qualified missing quantities; planned pieces are not measured stock. `activity_started`/`activity_completed` retain phase versus task identity and active/passive/auxiliary classification. Tasks nested in passive phases do not close their parent.
- Duration uses occurrence instants; active labor integrates adjacent nonoverlapping worker-count segments. Explicit zero on passive work gives zero continuous labor. Shared-work pool/allocations count one 30-minute input once before splitting, independently of anonymous operation declarations. Missing allocation is not 30+30 reconciled minutes.
- Each movement identifies batch/part, from/to and quantity/unit; validate known available source, preserve split sums and every join source. Resource release identifies its reservation and cannot release another batch. Observed constraint deviations are retained with reasons, not rescheduled; malformed histories or unsupported commands fail import atomically.
- `asOf` is virtual projection time, `lastEventAt` is last consumed occurrence, `lastSourceReadAt` is the separately labeled successful local fixture-read confirmation (not a LIVE heartbeat). Pause/long passive gaps are not source failures. Recording timestamps and local read confirmation are excluded only from parity comparison, not erased from provenance.

### Assumptions

These are unconfirmed planner choices within canonical behavior, not user-authored technical decisions:

- A1. Default A/seed 1, paused at fixed fixture start; seed deterministically varies authored example offsets only, never acceptance quantities, process rules or random wall-time behavior. Pin a small versioned PRNG and checked-in expected sequence fingerprints. Import always uses its explicit events, never regenerates them from seed.
- A2. Aggregate node status is a summary of batch/activity rows: blocked → active → waiting → unknown → complete → idle precedence, with every underlying status/reason retained. Active means a started/uncompleted activity; waiting means a declared ready intention awaits a known predecessor/person/resource; blocked means a known violated constraint; unknown means insufficient applicable evidence. Untouched known work is idle, all finished work complete. These presentation rules cannot create events, occupancy or quantities.
- A3. Inline details (not the existing modal) avoid copying its missing dialog/focus semantics. Native HTML node buttons over the SVG provide keyboard activation; nodes never move by dragging. SVG paths/arrows are the sole diagram drawing surface, not a second renderer hidden behind a graph library.
- A4. Filters hide/dim via the shared selector without removing geometry, and filter scope is labeled on all aggregates. Shift is a synthetic interval/category, not access to WRK records. A batch path shows ordered transfer history, including waste, separately from possible topology paths.
- A5. These technical defaults need runtime verification, but no missing product input prevents implementation. Pixel spacing, exact control grouping and bounded animation duration may be refined without changing R1–R9.

### High-Level Technical Design

Data-flow sketch: validated fixture → immutable event prefix + virtual time → pure projection → shared filtered view → SVG / HTML list / inline details. Separately, topology + template → cached geometry → SVG; confirmed transfer IDs → isolated visual overlay. Projection never reads the geometry or overlay.

Playback transition sketch:

| State / trigger | Next state and effect |
|---|---|
| ready or paused / play | playing, anchor monotonic elapsed time |
| playing / tick or speed | settle virtual time, ordered due events; re-anchor on speed |
| playing / pause | paused, cancel scheduling and freeze at settled time |
| ready or paused / step with next event | paused, one event and its occurrence time; ended only at terminal boundary |
| ready or paused / no next event before end | Step disabled; Play advances remaining time without an event |
| playing / terminal boundary | ended, no scheduled callbacks |
| any / restart or valid replacement | ready, fixed initial prefix and cleared transfer overlay |
| any / invalid replacement | previous valid run retained, visible import error |

Playback protocol sketch: file choice pauses the run → byte/depth/schema/reference/history validation → atomic fixture installation → pure projection → explicit play. A second choice invalidates the first pending read. A failed candidate leaves the old run paused and recoverable. Decorative movement can be switched off independently at any stage.

### Dependencies and Waves

Wave 1: U1. Wave 2: U2 and U4 independently after U1. Wave 3: U3 after U1/U2, and U5 after U2/U4. Wave 4: U6 after U3/U5. Wave 5: U7 after all feature units. This is one connected delivery, not permission to stop after fixtures or UI. Shared projection contracts are inputs; OBS persistence and MAP-002 are not prerequisites.

### Risks and System-Wide Impact

Untrusted local files can exhaust parsing or spoof facts: KTD7 closes this boundary before playback. The implementer owns its negative tests. Anonymous metadata cannot establish attendance; R5 prevents that inference. Fixture-only labels are mandatory even on manual-equivalence tests. No new legal processing purpose, retention, migrations or backup/restore procedure is introduced; reopening the exported file is the recovery path. Actual personal/business records must not be imported; the repository owner retains all actual-data release decisions.

The only planned shared-domain change is allocation-helper extraction with economics regressions. The only shared-UI change is a navigation link. CI adds one MAP production smoke after the existing build; no unrelated smoke or required-check enforcement redesign. Rendering performance risk is addressed by stable geometry and an isolated cue layer, with bounded fixtures, not a speculative optimization project.

### Sources and Research

Patterns: `src/components/PageLayout/index.tsx`, `src/components/Button/index.tsx`, `src/components/InputField/index.tsx`, `src/components/Header/index.tsx`, `src/styles.css`, `src/media-queries.css`, `src/features/operational-balances/components/SalesCsvPreview.tsx` and shared APIs above.

Official documentation consulted through Context7: [Next client boundary](https://nextjs.org/docs/app/api-reference/directives/use-client) (requested 16.4.6, served 16.4.5) supports KTD1's serializable server/client split and fixed initial render. [Zod](https://zod.dev/api) (4.1.13) supports strict payloads, bounded arrays and cross-reference refinements in KTD7; structural parsing does not replace history validation. [XState delayed transitions](https://stately.ai/docs/delayed-transitions) supports cancellation on state exit in KTD4. Context7 served current Stately docs containing some v6 material: use only installed v5 APIs and injected-clock tests, never v6 choice/timeout syntax. No external service or graph package is selected.

---

## Implementation Units

### U1. Freeze the fixture and import contract

**Goal:** Give fixtures and file exchange one strict, synthetic, independently testable contract.
**Requirements:** R1/R3/R9; KTD2/KTD3/KTD7.
**Dependencies:** None.
**Files:** Add `src/features/flow-map/schema.ts`, `validation.ts`, `schema.test.ts`, `validation.test.ts`; add `docs/formats/flow-map-fixture-v1.md` with field/payload table and supported-version rules.
**Approach:** Separate raw JSON shapes from normalized internal quantities and trusted IDs. Version event payload unions and topology/constraint inputs; validate references/history before returning a usable fixture. Keep exact arithmetic in existing quantity/money utilities. Public import is simulation-only; manual parity is a test adapter, not an import mode.
**Execution note:** Establish failing contract examples before building the parser/validator.
**Test scenarios:**
1. A minimal valid opening/transfer/phase/task/reservation history parses with original kg display, normalized g and distinct occurrence/recording times. Equivalent 0.000001 kg and 0.001 g yield the same quantity; 0.0000001 kg is rejected.
2. Reject unknown versions/types, wrong partition/source, prototype keys at any depth, duplicate identities/sequences, dangling lineage/resource/node refs and cyclic topology without a partial result.
3. Reject oversized/deep files, malformed UTF-8/JSON, negative/zero movement, fractional staffing/pieces, excess mass precision, unsafe numeric times, invalid offsets, end-before-start and incompatible conversions.
4. Reject completion without start, overlapping segments, invalid releases or overdraw; missing optional capacity/window remains an explicit qualification, not a malformed fixture.
**Verification:** Typed validated data is the only path into replay; format documentation and positive/negative fixtures agree.

### U2. Materialize A/B/C/D and normalize their domain projection

**Goal:** Reconstruct the canonical sample outcomes without a scheduler or animation-generated facts.
**Requirements:** R1/R3/R5/R6; all Acceptance Examples; KTD2/KTD3/KTD6.
**Dependencies:** U1.
**Files:** Add `src/features/flow-map/fixtures.ts`, `projection.ts`, `selectors.ts`, `fixtures.test.ts`, `projection.test.ts`, `selectors.test.ts`; add `src/features/economics-investment/allocation.ts`, `allocation.test.ts`; modify `src/features/economics-investment/evaluate.ts` and `evaluate.test.ts` only for helper reuse.
**Approach:** Generate complete authored events from version/seed, with exact expected outcomes independent of playback. Map event prefixes into versioned node/batch/activity/transfer projections. Extract the existing pool quantity/share calculation, not the entire economics evaluator. Store provenance, stock lineage, qualifications and reservation identity in domain results; selectors do filtering and status summary only.
**Test scenarios:**
1. Repeat seeds 0/1/uint32-max across all scenarios: identical sequences/results; no date/random global dependencies; required geometry fixture contains all topology features.
2. B yields serialized 12-piece reservations against 20, with explicit wait; remove capacity or kg→piece conversion and only the dependent conclusion becomes unverified. Missing technological window stays separately unverified.
3. C conserves 20 = 19.5 + 0.5 kg with zero known source after transfer/loss; waste cue references one debit. Split 20 pieces into 12/8 and preserve both sources at a join.
4. D retains a passive phase during an embedded task and staffing gap, with zero passive transport cues. Start/completion alone create neither movement nor occupancy; changing A leaves B facts unchanged.
5. Normalize test-only manual IDs/source/recording metadata: every prefix matches simulation domain output, including 15+15 shared person-minutes; missing allocation yields unreconciled cost, not double labor or unique-person count.
6. Preserve known zero versus missing end/quantity/capacity; elapsed duration and remaining estimate differ. Repeated projection/filtering is pure and creates no fresh transfer cues.
**Verification:** Assert exact canonical outcomes, not generator-versus-itself snapshots; existing economics behavior remains unchanged after helper extraction.

### U3. Implement chronological virtual playback

**Goal:** Make all playback controls deterministic and safe across timing and lifecycle boundaries.
**Requirements:** R2/R3; KTD3/KTD4.
**Dependencies:** U1/U2.
**Files:** Add `src/features/flow-map/playbackMachine.ts`, `clock.ts`, `playbackMachine.test.ts`, `clock.test.ts`.
**Approach:** XState owns transitions and timer lifetime; pure arithmetic owns elapsed virtual time and due-prefix calculation. Keep domain events separate from display ticks and visual queues. Replace/restart/unmount invalidates old callbacks; no frame-based event increment.
**Test scenarios:**
1. At virtual 08:00 pause freezes time and results; step consumes exactly one of multiple same-time events; restart restores cursor zero and the fixed initial projection.
2. Complete A/B/C/D at 1× and 60×, with delayed ticks and mid-run speed changes: event order, quantities, intervals and person-minutes equal direct replay.
3. Pause halfway to the next event, change speed while paused, resume, and cross the event once; no elapsed-time jump or double event.
4. Terminal passive tail, zero events, last-event step, repeated play/pause and restart-from-ended obey the transition table. Exhausted cursors disable Step but permit Play through a remaining tail; reaching the declared end becomes ended. Empty history is distinguishable from import failure.
5. Replace fixture during playback and stop the actor/unmount: old callbacks cannot advance the new run; Strict Mode lifecycle does not create two drivers.
**Verification:** Use injected monotonic/fake clocks, not real-time waits; normalized results match U2's independent expected examples.

### U4. Compute stable geometry for two templates

**Goal:** Produce one deterministic geometry API independent of changing production state.
**Requirements:** R4/R7; KTD5.
**Dependencies:** U1.
**Files:** Add `src/features/flow-map/geometry.ts`, `geometry.test.ts`.
**Approach:** Return immutable rectangles, arrow paths, lane assignments and bounds for both templates. Stable ranks/zones/ID order handle roots/joins/parallel branches; viewport transform belongs to presentation, never topology. No layout dependency or canvas renderer.
**Test scenarios:**
1. Two opens of the 8+ stage/2-root/2-batch topology yield equal geometry, readable multirow groups and directed edges terminating at the correct nodes.
2. Every U2 projection update and filter leaves node/edge coordinates identical. Same topology with reordered input arrays normalizes to the same result.
3. Templates differ geometrically but preserve graph identities; all domain results remain byte-equivalent after canonical serialization.
4. Bounds contain labels and edge lanes; disconnected roots and parallel edges remain deterministic; invalid topology is rejected at U1 rather than hanging layout.
**Verification:** Numeric/path assertions plus later real-screen inspection; snapshots alone cannot establish readability.

### U5. Build the read-only diagram, equivalent list and exploration

**Goal:** Let users inspect the same facts through SVG and accessible HTML without relying on motion.
**Requirements:** R4–R9; KTD5/KTD6; A2–A4.
**Dependencies:** U2/U4.
**Files:** Add `src/features/flow-map/components/FlowMap.tsx`, `FlowList.tsx`, `NodeDetails.tsx`, `TransferOverlay.tsx`, `FlowMap.module.css`, `FlowMap.test.tsx`, `FlowList.test.tsx`, `TransferOverlay.test.tsx`; add `src/features/flow-map/viewport.ts`, `viewport.test.ts`.
**Approach:** Accept projection, geometry and selection as inputs. Use shared Button and feature-local CSS Modules/tokens. Expose bounded zoom buttons, directional pan buttons and fit plus pointer/touch viewport pan, never draggable nodes. Use native named node buttons and an inline details region with predictable focus/return. Static arrows/transfer history remain when the separate cue overlay is disabled.
**Test scenarios:**
1. Diagram/list/details show identical quantities, units, statuses, source and errors before/after a batch update; incomplete duration never hides known quantity.
2. Tab/Enter/Space open nodes and batch paths; Escape returns focus from details; viewport buttons support keyboard-only zoom/pan/fit. No click action edits a domain object.
3. Batch/product/shift filters scope both views and totals consistently; no matches is an explicit empty filter result, not a source error. Replacing a fixture clears invalid selection safely.
4. Transfer cue IDs arise only from newly consumed transfer/loss facts; four-hour fermentation/idle produces zero cues. Pause, reduced motion and motion-off clear/disable cues without dropping history or numbers.
5. Geometry is not recomputed and the full diagram is not rendered on each animation frame. Verify with a render/geometry-call probe; viewport transforms change neither domain nor layout data.
**Verification:** Component behavioral assertions and U7 screen matrix confirm equivalent access; no inaccessible modal pattern is copied.

### U6. Connect route, controls and versioned file round-trip

**Goal:** Deliver the actual choose → play/pause/step/restart → inspect → export/import user flow.
**Requirements:** R1/R2/R7–R9; KTD1/KTD2/KTD4/KTD7.
**Dependencies:** U3/U5.
**Files:** Add `src/app/(app)/flow-map/page.tsx`, `src/features/flow-map/components/FlowMapWorkspace.tsx`, `FlowMapWorkspace.module.css`, `FlowMapWorkspace.test.tsx`, `src/features/flow-map/fixture-json.ts`, `fixture-json.test.ts`; modify `src/components/Header/index.tsx` for “Mapa procesu — demo”.
**Approach:** Fixed SSR-safe initial fixture; browser timing/file APIs start only in client lifecycle/events. Reuse PageLayout/InputField/Button. Put scenario, seed, speed, playback, motion and template controls before exploration; show persistent SYMULACJA/provenance and explicitly local file actions. File round-trip exports the entire fixture, not opaque machine state; reopening starts at its fixed beginning. Do not send imported bytes or add an admission button.
**Test scenarios:**
1. Operate A/B/C/D with keyboard and real workspace handlers; changing seed/scenario/template has the KTD4/KTD5 effects, not a hidden reset on ordinary status updates.
2. Export a completed B fixture, import its actual text/file, replay and compare exact normalized results; differing seed metadata cannot override materialized events.
3. Cancel file picker, import malformed/unsupported/oversized data and simulate read failure: prior run stays paused/intact with a focused Polish error. Newer file/scenario selection wins a delayed read race.
4. Blob creation/download failures are visible; object URLs revoke on completion/replacement/unmount. All imported strings render as escaped text.
5. No server action, Payload call, upload or mutation request occurs; anonymous access gets synthetic content only, with source-read confirmation distinct from last-event and virtual projection time.
**Verification:** Integrated component flow proves actual handlers and serialization; U7 verifies the built route rather than only module exports.

### U7. Supply production, browser and source-qualified evidence

**Goal:** Demonstrate the complete bounded task and record what was actually checked.
**Requirements:** R1–R9, `docs/projects/README.md#common-evidence`, `docs/engineering-assurance.md#ass-release-evidence`.
**Dependencies:** U1–U6.
**Files:** Add `scripts/flow-map-smoke.ts`, `src/tests/flow-map-isolation.integration.test.ts`, `docs/architecture/flow-map.md`, `docs/verification/flow-map.md`; modify `package.json` for `test:map:production`, `.github/workflows/verify.yml` and only the TASK-MAP-001 section in `docs/projects/flow-map.md` for supplied evidence/state.
**Approach:** Production smoke starts an owned loopback Next production server on an unused port with a disposable confirmed synthetic DB/environment. Follow owned-child readiness/error/cleanup patterns in `scripts/production-smoke.mjs`. CI invokes MAP smoke after its existing production build. HTTP smoke proves route/label/asset delivery and no server data dependency; it must not claim browser interaction proof. Use the available real browser tooling for the operator matrix below, and retain bounded screen/network/console receipts. No new browser or graph dependency is required.
**Test scenarios:**
1. Built `/flow-map` is accessible without session, has correct source/version/control shell and resolves its assets. Owned-server startup failure or occupied port fails, never attaches to an unrelated service.
2. In an isolated DB, establish protected-record baseline, operate demo/import/export in the browser, then independent readback is unchanged. Check browser network for zero MAP API reads/writes; existing protected endpoints still deny anonymous access. Integration test verifies no new collections/endpoints or fixture admission path, without inventing persistent EVT tables.
3. Actually complete the browser flow/matrix below, including download/re-upload and malformed import recovery; record failures and reruns separately.
4. Preserve shared PRC/STK/ECO, recipe/history, and existing feature regressions. A failed/missing check remains failed/pending in the evidence record.
**Verification:** Source-qualified receipts link exact canonical AC to test/browser result and current build; task completion requires both module and real-flow evidence.

---

## Verification Contract

Future execution only: no product test, build or smoke result is asserted by this plan.

| Check | Required evidence |
|---|---|
| Install/environment | Lockfile install via `npm ci`; `.node-version`, Node/npm and dependency/lockfile provenance recorded |
| Unit/component | `npm run test`: U1–U6 tests plus existing regressions, with concrete counts and failures/skips |
| Integration | `npm run test:integration`: disposable MAP isolation and existing suites; no real target |
| Static/security | `npm run lint`, `npm run typecheck`, `npm run security`; assess findings and record any owner-approved deviation |
| Production | `npm run build` **before** `npm run test:map:production`; retain existing production smoke steps and their results |
| CI | Existing Verify on PR/main, add MAP smoke after build; fail on critical failed checks. CI configuration alone does not establish activated merge enforcement |

Production build provenance follows the existing assurance contract: record source SHA, relevant uncommitted runtime diff if present, build time/ID and actual ordering of build → owned server → smoke/browser. Rebuild after runtime changes. A clean tree is not proof of freshness, and an older build result is not current-head proof. No self-verifying build/source receipt redesign or B2B harness fix is required by MAP.

Real browser matrix (built server; host browser tools are sufficient):

| Surface | Actual actions and assertions |
|---|---|
| Desktop 1440×1000 | Navigate via new link; choose B/seed, play 60×, pause, step one tied event, restart; inspect both batches, path/filters, details, zoom/pan/fit and both templates |
| Phone 390×844 | Complete A and file round-trip; controls/details/list remain reachable, touch pan works without trapping page scroll, no structural document overflow |
| Tablet 768×1024 | Inspect B waiting and C waste, both templates and list; controls remain usable at 200% zoom |
| Desktop keyboard only, 200% zoom | Scenario/seed/playback, map node and batch path, filters, list, viewport controls and details close/return all work with visible focus and meaningful names |
| Reduced motion + motion-off | D and four-hour passive interval retain time/state/quantities with no particles; explicit transfers remain readable as static arrows/history |
| Import/error/network | Download actual JSON, re-upload and replay identical output; corrupt version/ref/unit is visibly rejected without replacing the prior run; no payload upload/API mutations, no console/hydration errors |

Also compare 1×/60× and both templates through injected-clock tests; do not wait hours in the browser or replace real interactions with a preseeded final screenshot. Capture neo-brutalist token consistency, textual legend, known-zero/missing/error distinction, list equivalence and responsive details. Log each matrix row as executed/pass/fail/pending, with environment and screenshots where useful. No broad accessibility certification is claimed.

---

## Definition of Done

- U1–U7 deliver their stated behavior and proof; no unit is complete from a shell page, seeded final state or unexecuted test description alone.
- Every TASK-MAP-001 covered MAP-REQ/AC has a result in `docs/verification/flow-map.md`; conditionally future LIVE/authorization clauses are marked not exercised with their exact boundary, not passed by the synthetic route.
- Independent expected values prove chronology, 15+15 allocation, C conservation, passive zero movement, stable geometry and invariant results across speeds/templates/manual normalization.
- Production build/smoke, real browser JSON round-trip, keyboard, phone/tablet/zoom and motion checks have source-qualified receipts. Missing required proof blocks completion; legal/real-data gates remain separate.
- No production data/API writes, new persistent state or graph dependency; no abandoned experimental renderer, scheduler, fixture shortcuts or dead code remains.
- Update only the task's state/evidence home when evidence warrants it. This plan is not a second task tracker and does not authorize commits, pushes or shipping.
