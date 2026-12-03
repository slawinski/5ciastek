---
title: Manual Workforce Schedules - Plan
type: feat
date: 2026-12-03
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Manual Workforce Schedules - Plan

## Goal Capsule

- **Objective:** Kierownik może przygotować, ponownie otworzyć i opublikować grafik zespołu oraz zmienić go lub anulować bez utraty poprzedniej treści.
- **Means:** A bounded TASK-WRK-001 workspace on the installed Next/Payload/custom SQLite stack, using immutable schedule snapshots and publication/cancellation receipts (KTD1–KTD7).
- **Authority:** `docs/product-plan.md` → `docs/projects/workforce.md#task-wrk-001` → `docs/specs/workforce.md` → `docs/engineering-assurance.md` and `docs/design-system.md`.
- **Selection:** WRK follows the completed bounded sales-admission increment under the ranking in `docs/plans/2026-11-27-1647-feat-approved-production-plans-plan.md`. Caller reports PR59 merged at `0d2d5d6523be1347361c76f0605b45cc8aff83df`; this is base provenance, not a new verification receipt. No additional OPS increment is included.
- **Execution profile:** Five dependent units, one connected manual scheduling increment. Host owns implementation and evidence; this artifact contains planned checks, not passed results. No branch/worktree/publication instructions are implied.
- **Stop conditions:** Stop if the installed adapter cannot establish atomicity, immutable snapshots cannot preserve history, or source evidence invalidates the bounded contract. Actual-worker use additionally requires WRK-REQ-020 and applicable P0 approval by the responsible deployment/privacy/legal owners.

---

## Product Contract

### Summary

Jeden interfejs obsługuje ręczny grafik dla 1, 2, 5 i większej liczby osób.
Zapis szkicu, publikacja, zmiana, anulowanie, historia i widoki dnia/tygodnia/miesiąca są odrębnymi, widocznymi czynnościami.

### Problem Frame

Zapisane ilości produkcji i import sprzedaży nie odpowiadają na pytanie, kto ma przyjść i kiedy.
Kierownik potrzebuje trwałej wersji grafiku, którą można odczytać podczas przygotowania następcy, bez utożsamiania planu z obecnością lub zgodnością prawną.

### Requirements

**People and manual planning**

- R1. Kierownik opisuje osoby przez stabilne identyfikatory, role, formę współpracy, dostępność i jawne kwalifikacje, używając tych samych modeli i formularzy dla 1/2/5/N osób. Usunięcie osoby z następnego szkicu nie usuwa jej z historii. Sources: WRK-REQ-002/003; WRK-AC-002.
- R2. Ręczna zmiana wskazuje istniejącą osobę, jednoznaczny dodatni przedział i przerwy wewnątrz zmiany; błędy wskazują pole bez częściowego zapisu. Nie wymaga planu PLN. Sources: WRK-REQ-004/023; WRK-AC-002/019.
- R3. Grafik ma dostępny widok dnia, tygodnia i miesiąca z lokalnymi datami, godzinami i przerwami; podane powiązania opisowe pozycji pozostają widoczne bez integracji PLN. Sources: WRK-REQ-004; WRK-AC-002; design-system UI policy.

**Time and qualification**

- R4. Czas przyjmuje lokalną datę/godzinę, strefę zakładu domyślnie Europe/Warsaw i jawny offset; luka DST jest błędem, powtórzenie wymaga wyboru wystąpienia. Zmiana strefy wyświetlania nie zmienia zapisanych chwil ani upływu czasu. Sources: WRK-REQ-007; WRK-AC-004/005.
- R5. Wynik pokazuje godziny planowane netto na osobę i razem bez podwajania nakładających się zmian oraz odrębnie kwalifikuje znaną dostępność i płatne planowane godziny. Nieznana dostępność, kwalifikacja, reguła płatności lub zastosowanie prawa pozostają jawnie niezweryfikowane. Sources: WRK-REQ-003/006/008/020; planned portion of WRK-AC-006.

**Lifecycle, access and failures**

- R6. Publikacja wiąże konkretną zapisaną wersję; nowy szkic nie zastępuje publikacji. Zmiana i anulowanie zachowują poprzednią treść, autora, czas i historię, a anulowanie także powód. Sources: WRK-REQ-005; WRK-AC-003.
- R7. Serwer odmawia nieuprawnionego odczytu i zapisu na każdej dostępnej ścieżce; konflikt wersji, ponowienie i awaria nie mogą częściowo zmienić publikacji ani dawać fałszywego sukcesu. Odczyty nie zapisują faktów domenowych. Sources: WRK-REQ-014/021; WRK-AC-011/017.
- R8. Polski interfejs zapewnia formularze osób/dostępności/umiejętności oraz zmian/przerw, odrębne przyciski publikacji i anulowania, odczyt tylko do podglądu historii i publikacji oraz stany pusty, oczekiwanie, błąd pola, odmowa i awaria źródła. Source: design-system UI/accessibility policy; TASK-WRK-001 flow.
- R9. ShiftPlan nie tworzy WorkSession, LaborSegment, płac ani formalnej ewidencji; dane rzeczywistych osób wymagają zewnętrznej oceny WRK-REQ-020. Nie wolno wymyślać norm ani deklarować zgodności. Sources: WRK-REQ-001/020; boundary portion of WRK-AC-001/012.

### Key Flows and Acceptance Examples

- F1. Osoby → zmiany/przerwy → zapis → ponowne otwarcie → dzień/tydzień/miesiąc (R1–R5, R8).
- F2. Publikacja G/v1 → szkic następcy → odczyt nadal oficjalnego G/v1 → publikacja następcy albo jawne anulowanie aktualnego grafiku → historia (R6–R9).
- AE1. **Covers R1–R3, R6, R8.** Ten sam ekran zapisuje tydzień właściciela, potem 2 i 5 osób; usunięcie jednej w następcy nie zmienia G/v1. Dwie rozłączne zmiany po 8 h dają 16 osobogodzin.
- AE2. **Covers R4.** Warszawskie noce 22:00–06:00: 2026-03-28/29 = 7 h, 2026-10-24/25 = 9 h, 2026-11-17/18 = 8 h przed przerwami. 2026-03-29 02:30 jest błędem; 2026-10-25 02:30 wymaga +02:00 lub +01:00.
- AE3. **Covers R2, R5.** Nieistniejąca osoba, koniec przed początkiem i przerwa poza zmianą blokują zapis. 06:00–14:00 z 30 min przerwy daje 7,5 h planu netto; płatność zależy od jawnej reguły, nigdy od samej długości przerwy.
- AE4. **Covers R6, R7.** Publikacja v1, zapis v2 i anulowanie v1 pozostawiają szkic v2 i historyczną treść v1; ponowienie starej udanej publikacji nie przywraca jej do stanu aktualnego.
- AE5. **Covers R6–R9.** Konkurencyjne publikacje/anulowania, odmowa sesji i rzeczywisty błąd COMMIT nie zmieniają poprzedniego spójnego odczytu ani nie pokazują sukcesu.

### Scope Boundaries and Coverage Qualification

This is the bounded manual Worker/ShiftPlan portion of TASK-WRK-001, including actual operator forms and lifecycle, not only persistence.
No WorkSession, LaborSegment, actual attendance, absence/leave recorder, solver, recommendations, PLN adapter, costs, payroll, global HR registry or app-account/Worker mapping is included.
Optional manual position labels carry no claim of validated production-plan linkage.
No export is provided. WRK-AC-012 is addressed only by the explicit formal-use boundary and external release gate, not claimed in full.
WRK-AC-006 covers only planned break/pay qualification; plan-versus-actual comparison remains TASK-WRK-004. WRK-AC-001 proves separation only, not operational labor/cost calculations. WRK-AC-011 proves server denial for this scheduling surface, not absent export/leave workflows.
WRK-AC-002/003/004/005/017/019 have direct bounded evidence targets; the WorkSession half of AC-004 remains outside this increment.

Automatic retries/offline sync, a calendar widget dependency and a generic event store are considered and not built: explicit retry, accessible lists and domain receipts meet this flow without adding synchronization or DEC-002 scope.
Reconsider only on a separately evidenced operator need.

---

## Planning Contract

### Assumptions

These are unconfirmed engineering choices from the caller's proposed direction, pressure-tested against the installed patterns; they are not session-settled decisions.

- AS1. Existing `administrator` represents installation manager and alone can read/save/publish/cancel all schedules. Baker/editor/anonymous have no workforce access. This avoids inferring worker identity from a login; delegated worker/self-service permissions require separate scope.
- AS2. Worker definitions are embedded snapshots in each schedule revision, not a mutable global people collection. Preserve Worker IDs across revisions of that schedule; identifiers do not establish an installation-wide HR identity or identity across independently created schedules.
- AS3. Availability is either unknown or explicitly supplied known intervals; known empty intervals mean known unavailable. Skills have explicit confirmed/absent/unknown state and no requirement inference. Unknown engagement is accepted and visibly unqualified.
- AS4. Calendar filtering selects shifts intersecting displayed local dates. Totals remain whole-schedule totals labeled `Cały grafik`; no selected-period aggregate or timezone-midnight conversion is promised.

### Key Technical Decisions

- KTD1. **Extend the installed application, not the stale generic stack sentence.** `package.json` establishes Next 16.4.6, Payload 3.94.2, React 19.3.1 and Zod 4; `src/db/sqlite.ts` supplies the local-file durable adapter. No stack migration or additional library is required (R1–R9).
- KTD2. **Two append-only, non-locking collections.** Add `workforce-plan-versions` and `workforce-publications`, both with `lockDocuments: false`. Revisions carry schedule key, increasing version, prior revision, schema version, immutable body, actor, recording time, request key and fingerprint. Body holds plant zone, Worker snapshots, stable ShiftPlan/break IDs and entered/UTC time values. Roles and engagement are separate fields; engagement categories are owner/employment/contract/other/unknown. Publication receipts carry schedule key, increasing sequence, kind publish/cancel, previous receipt, exact revision and actor/time; cancellation also references the current publish receipt and reason. Derive status instead of mutating history (R1, R6; AS2).
- KTD3. **Own actor-bound serialized transaction.** Follow the PLN service's request-threading pattern, but authorize AS1 independently. All command reads/writes share the authenticated request, private module-local Symbol authority and active transaction. Require non-null BEGIN, re-read head/current receipt inside the transaction and return success only after COMMIT. Busy BEGIN/stale uniqueness races are retryable conflicts; failed COMMIT is an unconfirmed persistence failure. Preserve command identity for explicit retry (R7).
- KTD4. **Bind commands to state and content.** Save expects head and current receipt, including explicit absence; publish expects head revision and current receipt; cancel expects current published receipt and observed head, allowing a successor draft. Request uniqueness is actor + command kind + request key, fingerprinting normalized full command including bases and target. Recheck present actor authority before replay. Matching committed retries return original result plus separately read current state; mismatched keys conflict. An already published revision returns its original publish receipt without appending/reactivating it, even under a fresh request key. Republishing after supersession/cancellation requires a newly saved revision. A fresh cancel requires the still-current publish; original cancel retries remain harmless (R6, R7).
- KTD5. **Set algebra over frozen instants.** Validate all intervals as half-open, end later than start; unique IDs, existing Worker references and contained positive breaks are server invariants. Round-trip local time + chosen offset through the IANA zone following `src/features/production-plans/deadline.ts`, then freeze UTC plus entered values. Per Worker, union shifts first and subtract the union of every declared break, so overlapping shifts cannot fill a break. Sum these net intervals for planned hours. Intersect with unioned known availability for verified available overlap; unknown availability yields unknown verified overlap, not zero or full availability. Report known outside-availability time separately. Paid planned time is gross shift union minus unioned explicitly unpaid breaks; unknown payment or contradictory overlapping paid/unpaid declarations yields unknown. Skills and unresolved legal applicability stay visible qualifications, not invented legal checks (R2, R4, R5).
- KTD6. **Protect every persistence surface.** Collection read ACL implements AS1 for list/ID/populated/history/body reads. Service-authorized creates additionally require the private Symbol and transaction; immutable hooks reject update/delete, including access-bypassing Local API without genuine authority. User operations explicitly enforce access and use the actual cookie session, never input actor/role. Protect audit-linked user deletion in `src/collections/recipes.ts` without adding Worker-account relations. GraphQL remains disabled (R7).
- KTD7. **Additive migration only.** Unique indexes cover schedule/version, schedule/receipt-sequence, per-collection actor/kind/request identity and one publish per revision (publish-only constraint, not cancellation's revision reference). Persist cancellation against the same revision without colliding with that publish uniqueness. Generate matching SQL/types/schema snapshot, then exclude unrelated legacy foreign-key regeneration from the new delta and snapshot. Do not edit historical migrations. Preserve legacy recipe/scenario/PLN/sales records on a populated copy (R6, R7).

Mutable Worker records were rejected because current edits would complicate historical readback; AS2 accepts deliberate per-schedule duplication instead of introducing a registry.
Mutable publication flags were rejected in favor of the existing immutable-receipt pattern. No competing mechanism needs a bake-off: local patterns and the bounded user flow determine the choice.

### High-Level Technical Design

**Data flow (KTD1–KTD3, KTD6):** typed forms → session-authenticated actions → workforce service → authenticated transaction → immutable collections; permission-filtered snapshot DTOs return through the service to calendar/history. Generic UI primitives stay shared; workforce forms/calendar stay feature-local.

**Lifecycle (KTD2, KTD4):** unsaved → saved draft v1 → publish receipt v1 → saved draft v2 while v1 remains official → publish v2 or cancel official v1. A cancellation leaves no official schedule until a new revision is explicitly published. Every old body/receipt remains readable to the authorized manager.

**Transaction sequence (KTD3, KTD4):** authenticate/validate → BEGIN IMMEDIATE → lookup request replay → verify fingerprint/current authority or expected bases/target → append → COMMIT → acknowledge. Any failure before confirmed COMMIT returns an error; no partial success.

**Command decision table (KTD4):** matching replay returns original fact; changed fingerprint conflicts; stale expected head/receipt conflicts; publish of an old already-published revision returns its original fact without a write; valid fresh transition appends. Highest committed receipt determines official state: publish gives that pinned revision, cancel gives no current publication. Highest draft version never substitutes for this receipt.

**Temporal projection (KTD5, AS4):** frozen instant intervals → per-person union/subtraction → schedule totals and qualified overlap/pay outputs; independently, format endpoints in selected display zone and filter by local date intersection. Date comparison uses formatted endpoint dates and excludes an end exactly at local midnight; it does not invent a local-midnight instant for date boundaries. Whole-schedule totals remain independent of calendar filtering.

### Source Trace and Impact

Single-pass static trace: `src/features/production-plans/service.ts` creates an actor request, starts the durable transaction, threads it through Local API reads/appends, checks replay/head and commits before returning. `access.ts` and `src/collections/production-plans.ts` protect immutable writes; do not copy their baker permissions or global Symbol registry into workforce.
`src/db/sqlite.ts` owns dedicated BEGIN IMMEDIATE connections and propagates COMMIT failures. This establishes a testable seam, not proof of the new service.
`src/collections/recipes.ts` already blocks user deletion when sales/PLN audit references exist; extend that narrowly for workforce.
No workforce producer was found in the targeted feature/module searches. No configured packs or matching solutions store supplied additional constraints.

[Payload transactions](https://payloadcms.com/docs/database/transactions) and [Local API access](https://payloadcms.com/docs/local-api/access-control) support shared request context and explicit access enforcement. Context7 has no indexed 3.94.2 version and served current docs; documentation defaults do not prove this custom v3 SQLite adapter. Keep explicit access and real-DB atomicity proof rather than assuming stock SQLite transactions.

Personal data includes Worker names/labels, availability, role, skills, engagement and actor audit references. Worker snapshots and aggregate-underlying bodies are private under AS1. Do not collect medical reasons or send data to AI/external recipients.
Implementer owns access/integrity/migration proof; deployment controller and responsible workforce/legal owner own actual-data purpose, legal basis, minimization, retention, rights and WRK-REQ-020 decisions. Append-only application controls are not indefinite-retention authority.
Migration changes require backup/restore proof; no RPO/RTO, retention interval, labor norm, payroll interpretation or compliance certification is invented.

---

## Implementation Units

### U1. Define snapshots, interval arithmetic and validation

**Goal:** A single typed Worker/ShiftPlan schema yields reproducible time and qualification outputs.
**Requirements:** R1–R5, R9; F1; AE1–AE3. **Dependencies:** Installed stack and existing explicit-offset pattern.
**Files:** Create `src/features/workforce/schema.ts`, `time.ts`, `intervals.ts`, `snapshot.ts` and adjacent `schema.test.ts`, `time.test.ts`, `intervals.test.ts`, `snapshot.test.ts`; add `src/tests/fixtures/workforce.ts`.
**Approach:** Implement KTD5 and AS2/AS3; separate untrusted form commands from server-owned frozen snapshots. Preserve IDs while editing and include optional manual position labels. Do not import investment/PLN domain schemas as workforce models.
**Patterns:** `src/features/production-plans/deadline.ts`, `schema.ts`, `snapshot.ts`.
**Test scenarios:**
1. Covers AE1/AE3. 1/2/5 people use one schema; missing/duplicate Worker, ShiftPlan or break IDs and dangling references fail at the correct field.
2. Covers AE2. Prove Warsaw 7/9/8 h nights, spring gap rejection, both autumn offsets and unchanged duration after presentation-zone change; reject impossible dates/zones/offsets.
3. Covers AE3. Reject zero/reversed intervals and external breaks; 8 h minus 30 min is 7.5 h net, with paid/unpaid/unknown results distinguished.
4. Overlapping 06:00–10:00 and 08:00–12:00 shifts give 6 h gross, not 8; a 09:00–09:30 break in either removes that half-hour from net despite the overlap.
5. Union overlapping availability before intersection; known empty availability gives zero verified overlap, unknown remains unknown. Paid/unpaid overlap contradiction and unknown break payment yield unknown paid result; explicit paid breaks do not reduce paid hours.
**Verification:** Pure cases establish interval semantics and field paths without any attendance or legal-rule engine.

### U2. Persist immutable revisions and publication/cancellation receipts

**Goal:** Save/publish/cancel/read preserve one coherent official state and historical bodies.
**Requirements:** R1, R2, R6, R7, R9; F1/F2; AE1, AE4/AE5. **Dependencies:** U1.
**Files:** Create `src/features/workforce/access.ts`, `service.ts`, `src/collections/workforce.ts`, `src/tests/workforce.integration.test.ts`; modify `src/payload.config.ts`, `src/collections/recipes.ts`, `payload-types.ts`, `src/migrations/index.ts`; add one timestamped workforce migration `.ts` and matching `.json` snapshot under `src/migrations/` (timestamp assigned at generation).
**Approach:** Implement KTD2–KTD4/KTD6/KTD7. Provide consistent list/head/current/pinned/history DTOs, with original retry result distinct from current state. Do not couple to scenario/PLN authorization helpers.
**Execution note:** Establish real SQLite contention and failed-COMMIT proof early; mocked transaction callbacks cannot validate this boundary.
**Patterns:** `src/features/production-plans/service.ts`, `src/tests/production-plans.integration.test.ts`, `src/db/sqlite.ts`, existing sales audit-deletion hook.
**Test scenarios:**
1. Covers AE1/AE4. Save/publish v1, save v2 removing a person, reopen v1 unchanged; cancel v1 while v2 exists and retain both bodies, receipt actor/time/reason and no official version.
2. Re-publishing the cancelled v1 requires a newly saved revision; an existing never-published head v2 may be published after re-reading the cancellation receipt. Replay old save/publish/cancel returns original identity without reactivation. Fresh key for an already published revision does not append another receipt; reused key with altered content/base/kind handling follows KTD4 uniqueness.
3. Covers AE5. Independent writers racing save/save, publish/publish and publish/cancel yield one committed transition and explicit stale/busy conflict. A stale cancellation cannot cancel a successor publication.
4. Covers AE5. Inject pre-commit failure and real busy COMMIT; independent connection sees no partial transition, same-key retry commits at most once after recovery, and BEGIN unavailable fails closed.
5. Deny anonymous/baker/editor read/write, forged JSON/context, direct/bulk update/delete and bypassed unauthorized Local API appends; genuine admin service succeeds. User deletion with workforce audit links is blocked for single/bulk paths.
6. Repeated list/current/pinned/history reads add no records; cancelling twice under new keys cannot create repeated cancellation facts; rollback preserves previous receipt chain.
**Verification:** Real migrated temporary DB, independent connections and immutable row counts establish atomicity, uniqueness and read-only history.

### U3. Expose actual-session commands and error contracts

**Goal:** Browser calls receive safe, actor-filtered results and actionable Polish errors.
**Requirements:** R2, R6–R8; F1/F2; AE3–AE5. **Dependencies:** U2.
**Files:** Create `src/features/workforce/workforce.actions.ts`, `validation.ts`, `workforce.actions.test.ts`, `validation.test.ts`.
**Approach:** Follow `src/features/production-plans/plan.actions.ts` for cookie-session authentication, delegating to the workforce service. Map field/denied/conflict/source/persistence outcomes without exposing Worker bodies or internal exceptions. Keep stable command identity on ambiguous failure.
**Test scenarios:**
1. Submitted actor/role cannot replace the actual session; unauthenticated/expired/downgraded sessions deny all commands and reads.
2. Covers AE3. Worker/time/break field paths serialize to useful errors; no client-supplied UTC or totals bypass server validation.
3. Covers AE5. Source failure is not an empty schedule; unconfirmed write is not saved/published. Old successful retry identifies both original result and different current state.
**Verification:** Action contract tests establish safe serialization; actual HTTP/session evidence belongs to U5.

### U4. Deliver typed people/shift forms and calendar/history workspace

**Goal:** Manager completes F1/F2 without editing JSON.
**Requirements:** R1–R9; AE1–AE5. **Dependencies:** U3.
**Files:** Create `src/features/workforce/components/WorkforceWorkspace.tsx`, `WorkerForm.tsx`, `ShiftForm.tsx`, `ScheduleCalendar.tsx`, `WorkforceWorkspace.module.css`, `WorkforceWorkspace.test.tsx`, `ScheduleCalendar.test.tsx`; create `src/app/(app)/workforce/page.tsx`, `src/app/(app)/workforce/[scheduleKey]/page.tsx`; modify `src/components/Header/index.tsx` and `src/tests/navigation-modal.test.tsx`.
**Approach:** Reuse PageLayout/InputField/Button and CSS tokens. Worker forms expose role, engagement, confirmed/absent/unknown skills and known/unknown availability with interval rows. Shift forms expose person, local endpoints/zone/offset, breaks/type/payment and optional position labels. Calendar uses accessible day/week/month lists under AS4. Present editable draft, read-only official and pinned history separately, with explicit publish and reason-required cancel controls. Display qualifications beside whole-schedule totals. Stable row keys and response-generation guards protect navigation and edits.
**Test scenarios:**
1. Covers AE1. Real form interactions add 1→2→5 people, shifts and breaks, save/reopen/publish, create successor/remove person, and retain official/history readback.
2. Covers AE4. Cancel official while successor exists; history keeps content/reason/actor, unsaved edits cannot be published, historic view has no mutation controls.
3. Covers AE2/AE3. Offset choice, field association/focus, cross-midnight day/week/month intersection and end-at-midnight exclusion work; filter changes do not relabel whole-schedule totals as selected-day totals.
4. Covers AE5. Pending/empty/denied/source/write failures are distinct, preserve form data and request identity as appropriate; stale response A cannot replace schedule B or overwrite newer edits.
5. Keyboard completes people, availability, skills, shift/break editing and lifecycle; labels/status remain understandable without color/motion. Non-admin navigation/control hiding accompanies server denial, not substitutes for it.
**Verification:** Meaningful component interactions plus actual screen review in U5; no JSON-only editor or calendar redesign dependency.

### U5. Prove the connected runtime, migration and restoration

**Goal:** Record reproducible synthetic evidence for the entire bounded flow.
**Requirements:** R1–R9; F1/F2; AE1–AE5. **Dependencies:** U4.
**Files:** Extend `src/tests/workforce.integration.test.ts`; create `scripts/workforce-smoke.ts`, `src/tests/fixtures/workforce-smoke.ts`, `docs/architecture/workforce.md`, `docs/verification/workforce.md`; modify `package.json`, `docs/index.md` and only TASK-WRK-001 in `docs/projects/workforce.md`.
**Approach:** Follow `scripts/production-plans-smoke.ts` and `scripts/operational-balances-smoke.ts` for owned disposable targets and cookie-authenticated actions/REST. Add proposed `test:workforce:production` script. Back up a populated pre-WRK copy, migrate, save/publish/cancel, restore into another owned target and read in a separate process. Keep historical migration SQL unchanged and inspect generated delta/snapshot for unrelated FK rebuilds.
**Test scenarios:**
1. Covers AE1/AE4. Built UI/action flow creates 1→2→5, saves/reopens, publishes, creates next draft, cancels and reads pinned/history after restart; do not substitute seeded snapshot JSON for form evidence.
2. Covers AE5. HTTP missing/invalid/expired session, baker/editor actions and REST list/ID/depth/populated/body/direct/bulk mutation deny without disclosure. Test authority downgrade while a form remains open.
3. Populated migration and restored process preserve recipe publications, scenario/comparison, PLN and sales admissions alongside workforce bodies and receipt chain; user deletion cannot erase audit history. Test migration failure only on an identified isolated target.
4. Phone/tablet/desktop, high zoom, keyboard/focus and reduced motion expose usable forms, calendar, qualifications, explicit lifecycle controls and error states.
**Verification:** Evidence names exact SHA/environment, actual commands/results, failures and omissions; recovery includes readback, not only dump success. TASK-WRK-001 remains in-progress with qualified release gates until all applicable evidence/approvals exist.

---

## Verification Contract

No application tests/builds are executed by this planning run. The implementation verification budget is one focused pass per unit, one final required suite/build pass, one new built-server smoke, one populated migration/restore drill and one browser matrix. Repeat only for changes, failures or unresolved evidence; this budget never waives a required case.

| Check | Implementation command/method | Evidence |
|---|---|---|
| Reproducible baseline | Node from `.node-version`, lockfile install when needed | No unrelated dependency churn |
| Domain/actions/components | Focused new test files during units; final `npm run test` | U1/U3/U4 and existing regressions |
| Static | `npm run lint`, `npm run typecheck` | No introduced failures |
| Persistence | `npm run test:integration` | U2/U5 real race, COMMIT, deletion and recovery cases |
| Runtime | `npm run build`; proposed `npm run test:workforce:production` | Genuine authenticated actions and REST denials |
| Shared regressions | Existing production/scenario/plan/sales smoke scripts once against disposable targets | Auth, collections and additive schema remain compatible |
| Security | `npm run security` | Assess findings under assurance; documented owner/justification/review date for deviations |
| UI | Browser interaction matrix in U5 | Actual screen evidence, not component tests alone |
| Recovery | Populated copy migration and separate-process restored readback | Historical values/relations preserved |

Trace: U1/U4 → WRK-AC-002/004/005/019 and planned part of AC-006; U2/U3/U5 → AC-003/011/017; U4/U5 → design-system acceptance. AC-001/006/011/012 claims remain qualified under Scope Boundaries. No `release:validate` script or independent review result is assumed.

---

## Definition of Done

- F1/F2 and AE1–AE5 have actual executable/browser evidence, including same-model 1/2/5, cancellation with a successor draft and historical readback.
- All requested validation, access, retry/concurrency, COMMIT, populated migration and independent restore cases pass or have an explicit reviewed disposition; skipped checks are not passed.
- No mutable publication flag, partial publication, false success, stale-response overwrite or historical Worker-body dependency remains.
- Only TASK-WRK-001 records delivery state and evidence. Keep in-progress while applicable review/release gates remain; do not mark the entire canonical AC-006/012 delivered.
- Architecture/evidence document data classes, actor matrix, trust boundary, migration/recovery and actual-worker approval ownership without inventing legal/retention rules.
- Diff contains this bounded workforce flow and required evidence; remove abandoned implementation attempts and uncontrolled test artifacts.

### Deferred Implementation Details and External Gates

Migration timestamp/SQL names and a collision-free disposable smoke port are execution details, not product decisions.
Validate generated v3 lock/index/schema behavior against the installed package while implementing U2; if the KTD7 publish-only uniqueness cannot be expressed directly, implement the same constraint in the additive migration and matching snapshot rather than weakening cancellation/history.
The Bake Along reuse contract in TASK-WRK-001 applies only if that feature is reused; this flow reuses authentication, primitives and persistence, not Bake Along scheduling semantics.
Actual-worker purpose, legal applicability, retention, rights handling, operational handover and deployment approval remain external WRK-REQ-020/ASS-005 gates. Synthetic delivery neither waits for real worker data nor claims permission to use it.
