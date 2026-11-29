---
title: Approved Production Plans - Plan
type: feat
date: 2026-11-27
deepened: 2026-11-27
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Approved Production Plans - Plan

## Goal Capsule

- **Objective:** Piekarz może ponownie otworzyć zapisane ilości i terminy produkcji, a kierownik może wskazać jedną zatwierdzoną wersję bez utraty poprzedniej.
- **Means:** Deliver the complete `TASK-PLN-001` flow using pinned recipe publications and PLN-owned immutable revisions/approval receipts (KTD1–KTD5).
- **Authority:** `docs/product-plan.md` → `docs/projects/production-planning.md#task-pln-001` → `docs/specs/production-plans.md`, REC-REQ-001/002 and DEC-001 → `docs/engineering-assurance.md` and `docs/design-system.md`. This plan projects those contracts; it does not replace them or track task state.
- **Execution profile:** One bounded increment, five dependent implementation units. Use the installed application architecture. Planning evidence is static; no implementation or application checks were executed to create this plan.
- **Delivery owner:** The invoking workflow owns implementation, code review, browser evidence and eventual publication. The current `feat/mvp-two-investment-comparison` branch is research context only; implementation/publication requires its own isolated branch or worktree from a deliberately selected base.
- **Stop conditions:** Stop for a missing publication/scaling prerequisite, an inability to prove atomic approval on the installed adapter, or evidence contradicting the canonical contract. Actual-data release requires P0 evidence and the deployment owner's approval. Do not settle DEC-002 or widen this increment to event recording.

---

## Product Contract

### Summary

Przyrost obejmuje zapis i ponowny odczyt szkicu planu z opublikowanej receptury, ilością i terminem, a następnie jawne zatwierdzenie konkretnej wersji.
Historia i odczyt aktualnej zatwierdzonej wersji pozostają dostępne podczas edycji następcy.

### Problem Frame

Istnieją katalog, historyczne publikacje i przeliczanie receptur, ale wynik kalkulatora nie jest zapisanym planem pracy.
Brak trwałego wskazania ilości, terminu i zatwierdzonej wersji wymusza ponowne przepisywanie danych oraz utrudnia późniejsze użycie planu przez inne zdolności.
Portfel dopuszcza niezależne przyrosty, więc podstawowy plan nie musi czekać na rejestrator, prognozę lub solver.

### Requirements

These plan-local IDs bind only the selected task's coverage. Canonical behavior remains at the cited owner.

**Zapis i historia**

- R1. Piekarz zapisuje i otwiera pozycje ze stabilnymi identyfikatorami, wybraną publikacją, dodatnią całkowitą liczbą sztuk, jednoznacznym terminem w strefie zakładu oraz masami ze skalowania REC. Źródło: PLN-REQ-002/003, REC-REQ-001/002; PLN-AC-001/003.
- R2. Zatwierdzenie wskazanej wersji udostępnia niezmienną treść, a dopiero zatwierdzenie następcy zastępuje poprzednią wersję aktualną. Źródło: PLN-REQ-001/002/004; PLN-AC-002.
- R3. Odczyt odbiorcy zachowuje tożsamość planu i wersji oraz pochodzenie pozycji; szkic następcy nie zmienia wcześniejszego wyniku. Źródło: PLN-REQ-004; PLN-AC-002.

**Walidacja, uprawnienia i błędy**

- R4. Niepoprawna ilość, receptura nieopublikowana, niejednoznaczny lub nieistniejący czas oraz brak źródła lub przeliczenia powodują wskazany błąd bez pozornie poprawnego zapisu. Źródło: PLN-REQ-003; PLN-AC-003.
- R5. Serwer sprawdza prawo do zapisu i zatwierdzenia, ponowienie nie dubluje zatwierdzenia, a równoczesne sprzeczne próby pozostawiają jedną wersję aktualną i jawny konflikt. Źródło: PLN-REQ-007; PLN-AC-006.
- R6. Awaria odczytu, zapisu lub zatwierdzenia pozostaje widoczna i zachowuje poprzednią wersję bez częściowej publikacji; sam odczyt nie zmienia danych. Źródło: PLN-REQ-008; PLN-AC-007.

**Granice wyniku**

- R7. Zatwierdzenie nie oznacza wykonalności, nie tworzy wykonanej partii, nie publikuje grafiku i nie wysyła zakupu. Źródło: PLN-REQ-001; PLN-AC-002; REC-REQ-012.
- R8. Ekrany planu mają polskie opisy, odrębne stany szkicu i zatwierdzenia oraz dostępny formularz na telefonie, tablecie i desktopie. Źródło: `docs/design-system.md#ui-accessibility` i dowody wspólne `docs/projects/README.md#common-evidence`.

### Actors and Flows

- A1. Piekarz przygotowuje szkic i sprawdza masy oraz termin.
- A2. Kierownik zatwierdza wskazaną zapisaną treść.
- A3. Odbiorca odczytuje konkretną lub aktualną zatwierdzoną wersję; w tym przyroście jest to odczyt aplikacji i usługi, bez adaptera MRP.
- F1. Wybór publikacji → ilość i termin → podgląd skalowania → zapis szkicu → ponowne otwarcie (R1, R4, R6, R8).
- F2. Odczyt zapisanej wersji → jawne zatwierdzenie → edycja następcy → odczyt nadal aktualnej poprzedniej → zatwierdzenie następcy → historia obu wersji (R2, R3, R5, R7).

### Acceptance Examples

- AE1. **Covers R1, R4; PLN-AC-001.** Publikacja v1, 20 sztuk, `2026-11-22T06:00:00+01:00`, `Europe/Warsaw`: po ponownym otwarciu identyfikatory, termin i masy są takie same także po późniejszej publikacji receptury v2.
- AE2. **Covers R2, R3, R7; PLN-AC-002.** Po zatwierdzeniu P/v1=20 szkic P/v2=30 nie zmienia odczytu odbiorcy; zatwierdzenie v2 udostępnia 30 i zachowuje historyczne 20 bez skutków operacyjnych.
- AE3. **Covers R4; PLN-AC-003.** 0, −1 i 1,5 sztuki, receptura szkicowa, `2026-03-29 02:30 Europe/Warsaw` oraz `2026-10-25 02:30` bez wybranego wystąpienia są odrzucone z błędem pola.
- AE4. **Covers R5; PLN-AC-006.** Powtórzone zatwierdzenie tej samej treści zwraca ten sam wynik; konkurencyjne próby na tej samej podstawie nie ustanawiają dwóch wersji aktualnych.
- AE5. **Covers R6; PLN-AC-007.** Przy aktualnej P/v1 rzeczywisty błąd COMMIT zatwierdzenia v2 pozostawia P/v1 i nie pokazuje sukcesu; ponowne otwarcie historii nie zapisuje wersji.

### Scope Boundaries

The increment is all of `TASK-PLN-001`, not only storage or a form. It includes draft editing, approval, pinned/current readback, errors, permissions and recovery evidence.

Non-goals: execution events, solver, shift publication, attendance, financial calculations and purchasing. Approval is not a feasibility check (R7).
Automatic background retry and offline synchronization were considered and are not built: explicit retry with stable request identity satisfies R5/R6, while no recorder/offline contract applies. Reconsider only for a separately selected workflow with a demonstrated connectivity need.
A separate company/tenant model and a new manager role are not built: use the explicit authorization assumption below for this installation. Reconsider when an actual deployment requires multi-company or delegated approval scope.

#### Deferred to Follow-Up Work

`TASK-PLN-002` owns proposal intake, draft-analysis adapters, SKU-required exports and MRP handoff (PLN-REQ-005/006, PLN-AC-004/005). Preserve optional SKU as a genuine absence in this increment, without claiming these integrations.
All other independent projects remain candidates for a later selection; the priority assessment below is not a commitment to implement them together.

---

## Planning Contract

### Portfolio Priority and Selection

Select **TASK-PLN-001 first**. It has direct worker utility, one inspected implementation prerequisite and no unresolved domain decision at its boundary. It also supplies the approved-plan identity needed by later WRK, MRP, OPT and B2B handoffs.

The user delegated priority judgment. “Implement independent projects” is interpreted as choosing and delivering one complete increment under `docs/product-plan.md#delivery-guidance`, rather than starting thirteen partial projects. This resolves the breadth directive against the repository's explicit delivery rule.

The ordering below balances user value, current readiness, dependency leverage, implementation/maintenance burden and training burden. It is a dated judgment, not numeric ROI or a second task-state register. Task sections remain the source of delivery state.

| Order | Project / next candidate | Value and cost judgment | Readiness / prerequisite evidence |
|---|---|---|---|
| 1 | PLN / TASK-PLN-001 | High: stop re-entering approved production quantities; moderate persistence/UI cost, familiar recipe-based workflow | REC-005 publication/scaling code exists; DEC-001 accepted. No need for DEM/OPT/OBS. Inspecting `src/payload.config.ts` and routes found no PLN producer. |
| 2 | ASS / controls scoped to PLN | High: protect the new authoritative plan; mandatory proportionate work inside this increment, not a separate release epic | ASS-001/002/003/006 govern risk, access, recovery and evidence. Global enforcement/legal approval cannot be inferred from files or green CI. Complete external activation only with the appropriate owner/access. |
| 3 | OPS / TASK-OPS-001, one CSV source | High: physical/commercial balance exposes waste and stockouts and feeds DEM; greater mapping/reconciliation and operator-training cost than PLN | Source transaction identity, SKU, net/gross meaning, opening stock and trading hours must be selected. No supplied real source was verified; manual conforming facts are permitted. OPS-003's DEC-001 wording is stale against its decision owner, not a portfolio-wide blocker. |
| 4 | WRK / TASK-WRK-001 | High: visible availability supports fewer staffing conflicts; broader calendar/DST/UI and training surface | Manual scheduling is independent of PLN/OPT, but real people, break-payment rules and legal applicability need sourced inputs. Bake Along is not evidence of operational availability. |
| 5 | B2B / TASK-B2B-001 | High if contracts exist: protect orders and reduce transcription; moderate commercial validation and support burden | Manual form/verification is eligible without solver or DEC-004/005 resolution. No actual contract/MOQ/price source was supplied, so cannot claim immediate commercial return. |
| 6 | MAP / TASK-MAP-001 | Medium: understandable demonstration and reusable renderer; no real-data prerequisites, but substantial graph/control/accessibility scope | Explicitly fixture-ready without DEC-002 or live backend. It must include A/B/C/D, playback, geometry, renderer, list and JSON together; a drawing-only slice is not the task. |
| 7 | INV-development / TASK-INV-006 | High strategic value but broader cash-flow/uncertainty model and verification cost than the selected worker flow | Existing INV comparison code is useful groundwork. TASK-INV-005 remains in-progress with caller-owned built-server/browser gates, and growth adds seven families plus three assumption cases, not merely another comparison screen. |
| 8 | OBS / TASK-OBS-001 | High future value: sourced measurements can improve estimates; mobile capture and persistent concurrency add burden | DEC-002 explicitly blocks persistent envelope/order/concurrency. REC publication is present, but no authority was given to invent stream semantics. This moves OBS behind currently buildable work, not behind every project forever. |
| 9 | DEM / TASK-DEM-001 then baseline | High after source quality exists; audit/censoring and evaluation maintenance cost | Needs classified hourly history and availability; OPS-001 or an independent real source is required for actual-data release. Synthetic series cannot prove demand or savings. |
| 10 | FER / TASK-FER-001 | Medium until own-batch observations exist; collection/training burden precedes predictive value | Existing `src/features/fermentation/` calculators do not establish versioned batch observations or baker judgments. Readiness depends on sourced context and readiness/defect definitions; prediction is separate. |
| 11 | OPT / TASK-OPT-001 | Potentially high but expensive solver integration, objective choice and validation | Operational connected demonstration requires PLN-001 and WRK-001. No solver package is selected; INV's supplied-order evaluator is not a constraint solver. |
| 12 | AST / TASK-AST-001 | Medium after operational measures exist; a mostly empty dashboard has low present value | Sources of actual sales/waste/labor/margin are not verified. Read-only panel can precede AI, but three exact questions/provider/redaction require later scoped choices. No new agent surface is needed for PLN. |
| 13 | QLT / TASK-QLT-001 | Potentially high avoided-loss value when a device risk is established; hardware/procedure and ongoing calibration cost | No critical device, source, plant procedure, threshold profile or responsible approver was supplied. Fixture readiness does not make a real alarm system ready. |

OBS can rise immediately after DEC-002 is resolved; B2B or QLT can rise when a real contract or critical-device need is available. Re-rank after the selected increment's review using actual data rather than treating the table as a mandatory sequence.

### Value Measurement

The PLN value hypothesis is less time spent transcribing quantities/recipe versions/deadlines and fewer mistakes about the current approved version. It is not an observed saving.
Use one representative operating week of the same planning workflow before and one after adoption, with source task notes and a count of plans/items to make workload differences visible. If no real operation is available, report synthetic usability only.
Record preparation/reopening/approval time, transcription corrections and instances where a worker chose the wrong version. Include build effort, maintenance incidents and onboarding/support time in the comparison. Do not set a savings percentage, invented wage or calendar deadline.
The implementation DoD below proves the flow; a business benefit claim needs the deployment owner's comparable observations and cost basis.

### Assumptions

These are explicit, unvalidated agent bets under the user's autonomous priority authority, not session-settled feature decisions.

- AS1. Map the business manager to existing `administrator`. A `baker` may create/read/revise their own plans; an administrator may read/revise/approve plans in this single installation. An `editor` without either operational role has no PLN rights. Anonymous users have none. Publication authorization still applies to every returned snapshot. This is a conservative initial actor matrix, not a new global role hierarchy.
- AS2. Use an explicitly entered IANA plant zone with no guessed default. The synthetic acceptance fixture uses Europe/Warsaw. The form requires local date/time plus an explicit numeric offset, including selection of the occurrence in the autumn overlap; this avoids introducing an unverified timezone-conversion package.
- AS3. Pinned/current readback within the plan workspace and domain service is the bounded “recipient” demonstration. No actual MRP/B2B integration or export is required by TASK-PLN-001.
- AS4. The before/after operating-week comparison is a proposed measurement basis, not an agreed business threshold or proof of adoption. Do not delay synthetic delivery waiting for an actual operating bakery.

### Key Technical Decisions

- KTD1. **Use the installed Next/Payload architecture, without another migration.** `package.json`, `src/payload.config.ts` and `docs/architecture/mvp-zero.md` establish Next 16.4.6, Payload 3.94.2 and the local-file SQLite boundary. The generic current-stack sentence in `AGENTS.md` predates these artifacts; the selected task's provider and accepted architecture are already implemented. Do not revive TanStack Start routes or alter dependencies to reconcile that sentence.
- KTD2. **PLN owns two append-only collections: revisions and approval receipts.** Each saved revision has plan ID, increasing version, prior revision, creator, author, request identity, schema version, frozen item body and publication references. Each receipt references the exact revision, approver, prior approval and a monotonic approval number. Unique plan/version, plan/approval-number and approved-revision constraints protect histories; request-key uniqueness is scoped by actor and command kind. Current approval is the highest committed receipt, not the newest draft. Superseded is derived from the approval chain without rewriting old bodies (R1–R3).
- KTD3. **Use a PLN-specific authenticated transaction boundary over the existing durable adapter.** Do not call the scenario transaction helper: it hardcodes administrator-owner authorization. All revision/source/approval reads and writes in one command share the same authenticated request and transaction. Fail closed if begin returns no transaction; success is returned only after commit. The serialized writer must re-read expected draft head and expected current approval inside the transaction. Classify a rejected writer-lock acquisition or stale uniqueness race as a visible retryable conflict, not success or a claim that the business content is invalid. A failed COMMIT remains an unconfirmed persistence failure; retain command identity for explicit retry (R5/R6).
- KTD4. **Commands are bound to exact content and optimistic versions.** Save carries expected latest saved version and a stable request key. Approve carries the selected saved revision and expected current approval identity, including an explicit initial absence. Check for a conflicting reused key first, then recheck caller/source permission before returning any committed result. An already approved target returns its original receipt even under a new request key or different authorized approver; no second receipt is appended. For a new approval, require the selected revision to be the latest saved head and the expected approval to match. A retry of an old successful approval after a successor exists returns the old receipt without making it current. Other stale head/base attempts fail with a visible conflict and no write (R2, R5).
- KTD5. **Reuse REC snapshots and `scaleRecipe`; never trust submitted masses.** Resolve the selected publication with actor access, parse its snapshot and compute masses server-side on save. Persist the publication/version identity, original snapshot and computed decimal-string g values with the item; unit switching only formats those values. Approved readback uses stored values, not today's recipe. Preserve REC's known-mass/missing-composition qualifications instead of failing a usable weighing list or fabricating percentages (R1/R4).
- KTD6. **Validate the submitted instant against the submitted zone.** Adapt the explicit-offset round-trip pattern in `src/features/investment-scenarios/values.ts` locally for a deadline, rather than importing an investment schema or elapsed-hour helper. Validate the calendar date, offset, IANA zone and local round trip together. Store canonical UTC instant plus zone and entered occurrence/offset for reproducible readback; two valid autumn occurrences remain different instants (R1/R4; AS2).
- KTD7. **Enforce the AS1 matrix at collection and service boundaries.** Local API user operations explicitly disable access bypass and retain the authenticated actor. Use a server-only PLN write authority, following the non-JSON-forgeable symbol pattern in scenario access, plus collection hooks preventing direct update/delete and client-created approval records. Collection read filtering must cover lists, IDs, relationship population and stored bodies, including source-publication permissions; a service-only check cannot protect REST. Reject all unauthorized mutations before state changes (R5/R6).

KTD2 is preferred over mutable approved flags/current pointers because it reuses the inspected immutable-history pattern and makes supersession/read-only proof simpler. A generic event store would depend on DEC-002 and add unrelated ordering policy. No bake-off is warranted: no consequential mechanism remains open that needs competing implementations to evaluate.

Payload's current documentation is moving toward v4: its Local API defaults differ from installed v3, and generic SQLite documentation does not establish this repository's custom transaction guarantees. KTD3/KTD7 deliberately use explicit access settings and the inspected adapter, with real commit-failure proof required in U2/U5. Do not rely on documentation defaults or replace the adapter with the stock implementation.

### High-Level Technical Design

**Component/data-flow sketch — KTD1, KTD3, KTD5, KTD7**

| Stage | Input → output | Boundary |
|---|---|---|
| Plan workspace | User selection → validated command | Untrusted browser; computed preview is not authoritative |
| Server action | Cookie session → actor-bound service call | No caller-supplied actor, creator or approval right |
| PLN service | Command + publication → frozen revision or approval receipt | One transaction; source and expected-version checks |
| PLN collections / durable SQLite | Guarded append → committed records | Indexes and hooks; no direct update/delete |
| Read projection | Committed revisions + receipts → pinned/current/history DTO | Permission filtering before serialization; no writes |

**Lifecycle sketch — R2/R3 and KTD2**

| Existing state | User action | Visible result |
|---|---|---|
| No saved plan | Save 20 | Saved draft P/v1, no approved version |
| Draft P/v1 | Approve P/v1 | Current approved P/v1=20 |
| Approved P/v1 | Save successor 30 | Draft P/v2 alongside current P/v1 |
| Current P/v1 + draft P/v2 | Approve P/v2 | Current P/v2=30; P/v1 still readable as superseded |
| Any saved state | Open pinned/history | Same records and versions; no mutation |

**Approval protocol sketch — KTD3/KTD4**

1. Authenticate the caller and validate command shape.
2. Begin the PLN transaction, then resolve an existing request receipt or validate the expected head/base.
3. Check permissions and the saved target, append one approval receipt and commit.
4. Return the committed receipt and separately identify the current approved version; on failure return an error and retain the prior current version.

**Command decision sketch — R4–R6**

1. Invalid input or denied actor/source → field error or denial, no append.
2. Matching committed request → original result, no append.
3. Mismatched request or stale head/approval → conflict, no append.
4. Valid command → append and commit; failed write/commit → rollback and visible failure.

**Frozen-data sketch — KTD2/KTD5**

Authorized publication snapshot → server-scaled item body → immutable saved revision → approval receipt referencing that revision → current/pinned readback from the saved body.
Neither a newer recipe publication nor a new draft replaces an arrow's historical input.

### Behavior Trace and Research Evidence

A single-pass source trace establishes the reusable boundaries, not a runtime guarantee:

- `src/features/recipes/components/Catalog.tsx` loads authenticated publications, selects history and calls `scaleRecipe` for a read-only preview. `src/collections/recipes.ts` freezes publication snapshots and restricts their reads; no plan is created.
- `src/features/recipes/scaling.ts` parses the historical snapshot, derives targets from its base and returns exact rounded decimal strings through `precision.ts`. Missing starter composition retains weighing masses and qualifies analytics.
- `src/features/investment-scenarios/scenario.actions.ts` authenticates from server headers and delegates to services. `service.ts` threads a request/transaction through source reads and immutable writes, checks request fingerprints and expected revisions, and commits before returning.
- `src/db/sqlite.ts` owns a dedicated local-file client, starts an immediate write transaction and exposes commit failures. Scenario collection ACLs and symbols are domain-specific and cannot simply authorize baker plan saves.
- `src/tests/investment-scenarios.integration.test.ts` contains independent-connection durability checks, actual busy-COMMIT injection, competing writers and restore cases. Their source demonstrates a suitable test pattern; it does not prove a future PLN implementation or a test result in this run.

No production-plan feature, collection or route was found by targeted source search. The recipe project records link implementation evidence but still retain caller-owned review/release qualifications. No matching solutions store or configured packs provided additional evidence.

External implementation guidance: [Payload transactions](https://payloadcms.com/docs/database/transactions) supports sharing the active request across nested operations; [Local API access control](https://payloadcms.com/docs/local-api/access-control) distinguishes explicit access enforcement from bypass. Both inform KTD3/KTD7, subject to the installed-version/custom-adapter qualifications above.

### System-Wide Impact and Risk Ownership

Data is internal/business-sensitive plan content plus personal account/audit references. Domain owner: PLN. Implementer owns the threat/control/test mapping; deployment/release owner approves real use and backup/retention decisions. No worker identity list, new customer data or AI recipient is introduced.

| Risk / entry point | Required control / evidence | Accountable role |
|---|---|---|
| Forged action, direct REST or Local API append | AS1/KTD7 actor matrix; anonymous, editor, baker-approve, other-baker and forged-context denials | Implementer; release owner reviews |
| Stored snapshot leaks a private publication | Apply publication authorization to list/detail/populated relationships and body serialization; downgrade and private-source tests | Implementer |
| Lost acknowledgement, competing managers, stale drafts | KTD3/KTD4; actual database race/commit-failure and same-key retry tests, independent connection readback | Implementer |
| New migration damages existing recipes/scenarios | Additive schema, migration on populated copy, rollback/recovery drill with unchanged legacy readback | Implementer; recovery owner approves target |
| Account lifecycle changes audit/approval meaning | Do not infer authority from stored role or today's role of an author; retain stable IDs. Account deletion must not silently cascade plan history; verify existing user-delete behavior with new relations | Implementer; deployment owner governs retention |
| Wrong DST occurrence or guessed timezone | KTD6/AS2; spring gap, autumn offset and invalid-zone tests | Implementer |
| False approval/feasibility impression | R7/R8 labels and real UI readback; no side-effect producer calls | Implementer; domain reviewer |
| Actual-account/data use without deployment evidence | P0 under ASS-002/003/005/006; privacy purpose/retention, restore and activated release checks remain deployment gates | Deployment/release owner |

P1 event recording and P2 device/AI/food-safety approvals are not triggered by this synthetic plan workflow. Access/integrity/recovery obligations still apply. No retention period, labor norm, RPO/RTO or legal approval is invented.

### Implementation Constraints and Deferred Details

U1 → U2 → U3 → U4 → U5 delivers one flow. Unit boundaries are implementation packets, not independently complete product releases.
Exact migration timestamp, generated Payload types/import-map changes if required by the toolchain, SQL names and test-port assignment are implementation-time details. Do not change historical migrations or regenerate unrelated artifacts.
At implementation launch, confirm the selected base includes the inspected REC/scenario architecture. Pending MVP-2 publication is not permission to ship the unrelated comparison branch or to claim its remaining checks passed.

---

## Implementation Units

### U1. Define the plan input and snapshot contract

**Goal:** Validated plan items use existing REC arithmetic and explicit instants.

**Requirements:** R1, R4; F1; AE1, AE3. **Dependencies:** Existing REC publication/scaling provider.

**Files:** Create `src/features/production-plans/schema.ts`, `src/features/production-plans/deadline.ts`, `src/features/production-plans/snapshot.ts` and corresponding `schema.test.ts`, `deadline.test.ts`, `snapshot.test.ts` alongside them. Add `src/tests/fixtures/production-plans.ts`.

**Approach:** Define browser command input separately from server-owned saved bodies. Apply KTD5/KTD6 and AS2. Preserve stable item IDs when changing quantity or deadline, with explicit absence of optional SKU. Bind command schemas to expected versions/request identity for U2.

**Patterns to follow:** REC `schema.ts`, `scaling.ts`, `precision.ts`; the offset round-trip in investment `values.ts`, without moving the investment domain into PLN.

**Test scenarios:**
1. Covers AE1. A valid publication for 20 yields reproducible frozen item identity and decimal-string masses.
2. Covers AE3. 0, −1, 1.5, unsafe integer and missing publication inputs identify the item/field without a saved body.
3. Covers AE3. Reject Warsaw spring-gap 02:30 and autumn 02:30 without offset; accept +02:00 and +01:00 autumn occurrences as distinct instants.
4. Reject invalid calendar dates, unknown zones and offsets inconsistent with the zone; changing display zone does not change the saved instant.
5. Missing starter composition preserves known weighing masses and existing REC qualifications; 10→30→10 uses the same publication base.

**Verification:** Unit cases establish the serializable contract and no second mass engine. Database source failure is covered in U2, not replaced by a schema mock.

### U2. Persist revisions and atomic approvals with actor access

**Goal:** Save/approve/read commands obey the frozen-history and current-version contract on real SQLite.

**Requirements:** R1–R7; F1/F2; AE1–AE5. **Dependencies:** U1.

**Files:** Create `src/features/production-plans/access.ts`, `src/features/production-plans/service.ts`, `src/collections/production-plans.ts`, `src/tests/production-plans.integration.test.ts`; register in `src/payload.config.ts`. Add a new timestamped `production_plans` migration and snapshot under `src/migrations/`, updating `src/migrations/index.ts`. Adjust `src/collections/recipes.ts` only if the existing Users lifecycle permits cascade/history loss through the new relations.

**Approach:**
1. Implement KTD2–KTD4 over the existing adapter, with database uniqueness as well as expected-version checks.
2. Implement KTD7/AS1 across collection reads, server-controlled appends and immutable history. Keep source authorization effective for stored snapshots and relationship population.
3. Provide list, selected-revision/history and current-approved read models. Distinguish no approval from failed retrieval. Derive supersession without write-on-read.
4. Generate an additive migration, preserving preexisting recipes and scenarios and defining non-cascading audit relations.

**Execution note:** Establish the real database approval-race and failed-COMMIT cases early; mocks cannot validate the selected persistence boundary.

**Patterns to follow:** Scenario service/collection access structure and `src/tests/investment-scenarios.integration.test.ts`; do not reuse its administrator-only authorization helper.

**Test scenarios:**
1. Covers AE1. Create an actual publication, save 20 and read from an independent connection; republish/edit its recipe and verify unchanged saved values.
2. Covers AE2. Approve v1, save v2=30, read current v1, then approve v2 and read v1 as superseded with identical stored content. Pinned v1 read still returns 20.
3. Covers AE4. Concurrent approval of the same target/request commits once. Different competing content based on the same approval permits one current result; the loser receives an explicit conflict.
4. Covers AE4. Duplicate save/approve returns the committed identity; changed content/base under the same key conflicts. A fresh key for an already approved revision also returns its original receipt. An old approval retry after v2 does not restore v1 as current.
5. Covers AE5. Inject a failure after append and a real busy COMMIT during approval; independent reads show no partial receipt/current change. Retrying the original command after recovery commits once.
6. Deny anonymous/editor commands, baker approval, another baker's plan read/edit, forged authority/context, direct/bulk collection writes and immutable-history mutation. Include REST-facing collection access with depth/population and field bodies, not only service calls.
7. Missing/denied publication or scaling failure aborts the save without zero masses. A role downgrade or source denial must not expose a previously stored private publication through any read surface.
8. Two stale draft saves cannot silently overwrite; old/unsaved approval targets fail without changing current approval. Repeated list/history/current reads add no rows.
9. Saving/approving changes only PLN records and required technical metadata, not recipe publications, scenario data or any operational producer. Deleting an audit-linked account cannot erase version/approval evidence silently.
10. Writer-lock contention before append returns a retryable conflict; a failed COMMIT returns unconfirmed persistence failure. Neither path reports approval, and explicit same-command retry after recovery creates at most one receipt.

**Verification:** A migrated temporary database and independent connection prove R1–R7, including durable writes after contention. The integration suite is picked up by the existing integration glob, which excludes these files from Vitest.

### U3. Expose authenticated plan actions and safe readback

**Goal:** The browser receives actor-filtered results and actionable errors from the PLN service.

**Requirements:** R1–R6, R8; F1/F2. **Dependencies:** U2.

**Files:** Create `src/features/production-plans/plan.actions.ts`, `src/features/production-plans/validation.ts`, `src/features/production-plans/validation.test.ts`, `src/features/production-plans/plan.actions.test.ts`.

**Approach:** Authenticate from server headers using the existing action pattern. Validate commands server-side and map validation/denied/conflict/source/persistence outcomes to Polish results. Return exact saved/approved identities and a separately labeled current approval. Retain retry identity in the client contract until a command result is confirmed; never accept creator/approver claims from input.

**Patterns to follow:** Investment `scenario.actions.ts` and `validation.ts`, with PLN-specific authorization and narrow DTOs.

**Test scenarios:**
1. Session actor reaches save/approve/read; supplied actor or role fields do not override it.
2. A failed source read produces an error, not an empty plan or zero mass. Field paths identify the affected item/deadline.
3. Denied and unexpected failures disclose no private recipe content, credentials or internal exception text.
4. A successful old retry reports the pinned result distinctly from a newer current approval; no action reports success before service commit.

**Verification:** Action tests cover serialization/error contracts. U5 exercises authenticated built-server actions rather than claiming mocked headers prove HTTP/session behavior.

### U4. Deliver the connected Polish planning workspace

**Goal:** A baker and manager can complete F1/F2 on actual screens, including failure and read-only states.

**Requirements:** R1–R8; F1/F2; AE1–AE5. **Dependencies:** U3.

**Files:** Create `src/features/production-plans/components/PlanWorkspace.tsx`, `PlanWorkspace.module.css`, `PlanWorkspace.test.tsx`; `src/app/(app)/production-plans/page.tsx` and `src/app/(app)/production-plans/[planKey]/page.tsx`. Add navigation in `src/components/Header/index.tsx` and extend `src/tests/navigation-modal.test.tsx` for the new entry.

**Approach:**
1. Reuse PageLayout/InputField/Button and existing tokens/CSS Modules. Select a specific authorized publication in the workspace; show source version, quantity, g/kg masses and qualified missing composition.
2. Expose saved draft, current approval and historical revision as distinct states. Approval targets the displayed saved identity; unsaved edits cannot masquerade as approved content.
3. Apply AS1/AS2 to controls and use U3 outcomes for field errors, denials, loading, empty, retry and version-conflict states. Preserve the user's unsaved form on failures and ignore stale responses after plan navigation.

**Patterns to follow:** Recipe Catalog's publication/history choices and stale-response protection; scenario workspace's action/result separation. The recipe calculator remains read-only.

**Test scenarios:**
1. Covers AE1/AE2. Select publication, enter 20/deadline, save/reopen, approve, edit 30 and observe current 20 until explicit successor approval.
2. Covers AE3. Invalid quantity/deadline focuses an associated Polish field error without announcing saved state.
3. Covers AE5. Source/save/approve failure retains form data and old current version; retry uses the same command identity for the same operation.
4. Baker cannot approve; history mode has no mutating affordance. Direct action denial is still handled if rights change while open.
5. Late response for plan A cannot replace plan B or its current approval. Opening history leaves persistent record counts unchanged in U5.
6. Keyboard can select a publication, fill fields, save, approve and return to history; status is understandable without color or animation.

**Verification:** Component interactions plus actual phone/tablet/desktop and high-zoom browser review prove R8. No new shared design library or unrelated navigation redesign is needed.

### U5. Prove migration, recovery and the built-server flow

**Goal:** The increment has reproducible acceptance evidence, including the runtime boundary and preserved existing data.

**Requirements:** R1–R8; AE1–AE5; TASK-PLN-001 release evidence. **Dependencies:** U4.

**Files:** Extend `src/tests/production-plans.integration.test.ts`; create `scripts/production-plans-smoke.ts` and a narrowly scoped fixture helper under `src/tests/fixtures/production-plans-smoke.ts`; add its script to `package.json`. Create `docs/architecture/production-plans.md` and `docs/verification/production-plans.md`; update only the selected task section in `docs/projects/production-planning.md` with actual receipts and `docs/index.md` with the route/command reference.

**Approach:** Use exclusively owned, temporary synthetic targets and the confirmed migration wrapper. Back up a populated pre-PLN database, migrate a copy, save/approve plans, restore to another isolated target and verify pinned/current/history state in a separate process. The built-server smoke must drive cookie-authenticated actions and REST denials. Document failure history, exact SHA/environment and omissions rather than filling expected results as passed.

**Patterns to follow:** `scripts/production-smoke.mjs`, `scripts/investment-scenarios-smoke.ts`, migration/restore tests and `docs/architecture/mvp-zero.md`.

**Test scenarios:**
1. Covers AE1–AE5. Built app performs genuine publication→save/reopen→approve→successor→history through authenticated actions; independent database readback agrees.
2. REST list/detail/populated reads and direct/bulk writes obey AS1/KTD7, including invalid token, expired/missing session, editor and other-baker denial. GraphQL stays disabled.
3. A populated pre-PLN database keeps recipe snapshots and scenario comparison history after migration and restore; PLN revisions/approval chain survive restart with unchanged masses/instants.
4. Migration failure affects only its confirmed isolated target; restore/rollback instructions never reset an unknown or live DB. Removing the additive schema on a disposable copy preserves legacy data, with loss of PLN data explicit.
5. Real screens at phone, production tablet and desktop sizes expose errors, focus, history and current version at high zoom; reduced-motion mode preserves all information.

**Verification:** The Verification Contract and reviewed evidence establish completion of this task. Business savings, real-data approval and global ASS enforcement remain separate claims requiring their own evidence.

---

## Verification Contract

All entries below are planned checks, not results from this planning run. Use Node from `.node-version`, lockfile installation and explicit isolated database/secrets per `docs/index.md`.

| Check | Planned command or method | Required outcome |
|---|---|---|
| Dependency baseline | `npm ci` | Reproduce installed versions without unrelated lockfile churn |
| Static validation | `npm run lint`; `npm run typecheck` | No introduced lint/type failure |
| Domain/component regression | `npm run test` | U1/U3/U4 cases and existing REC/scenario regressions pass; no integration-file double execution |
| Migrated database behavior | `npm run test:integration` | U2/U5 acceptance, denial, concurrency, actual commit failure and recovery pass on owned temporary DBs |
| Built runtime | `npm run build` | Whole application builds with the installed stack |
| Existing HTTP regressions | `npm run test:production`; `npm run test:scenarios:production` after build | Recipe/scenario behavior remains intact |
| PLN HTTP acceptance | Proposed `npm run test:plans:production` wired in U5 | Cookie-session actions and direct REST denials prove the new flow |
| Security | `npm run security` | Assess reported vulnerabilities under the assurance policy, with owner/justification/review date for any accepted deviation |
| UI | Browser review of `/production-plans` and pinned history at phone/tablet/desktop, keyboard, high zoom and reduced motion | R8 with actual screenshots/interactions and explicit omissions |
| Recovery | Independent-process restored DB readback | Saved bodies, approved pointer projection and legacy records match; dump success alone is insufficient |
| Release evidence | Review actual CI/check activation with release owner before real use | Exact code SHA, environment, command results and omissions; no claim of enforcement without activation evidence |

No `release:validate` script exists in the inspected manifest. Do not invent one or treat its absence as a passed gate. The plan adds no agent tools or prompt-driven behavior, so no behavioral skill evaluation is required.

Traceability: U1/U2 → PLN-AC-001/003; U2/U4/U5 → PLN-AC-002/006/007; U3/U4/U5 → interface/access/error policy. PLN-AC-004/005 are deliberately not claimed by this increment.

---

## Definition of Done

- All five units satisfy their verification outcomes and F1/F2 run through the real application with synthetic publications, not precomputed plan JSON.
- R1–R8 and the selected canonical AC have actual, reviewed evidence. Save, approval, pinned history and current-approved readback agree after restart/restore and contention.
- No unreviewed source/snapshot access bypass, partial approval, silent stale overwrite or confirmed-success-before-COMMIT remains.
- The selected task section alone records implementation state and receipt links. The priority table and plan acquire no mutable progress state.
- Architecture/migration/recovery and field/actor/trust/retention applicability are documented proportionately; real-data approval remains the deployment owner's explicit decision.
- The diff contains only the selected increment and necessary evidence, with abandoned attempts, temporary fixtures outside controlled test paths and dead code removed.
- Existing `docs/ideation/` work is preserved. Delivery uses a deliberate isolated implementation base; this plan does not authorize publication of the existing MVP-2 branch.
