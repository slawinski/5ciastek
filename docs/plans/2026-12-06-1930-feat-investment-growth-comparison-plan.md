---
title: Investment Growth Comparison - Plan
type: feat
date: 2026-12-06
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Investment Growth Comparison - Plan

## Goal Capsule

- **Objective:** Właściciel działającej piekarni może porównać opcje rozwoju i ustalić, które są wykonalne na podanych warunkach, ile gotówki wymagają i jak zmienia się wynik przy innych założeniach.
- **Means:** Extend the existing saved scenario and pinned comparison workflow with a separate growth mode (KTD1, KTD4).
- **Authority:** `docs/index.md` → `docs/product-plan.md` → [TASK-INV-006](../projects/investment-scenarios.md#task-inv-006) → [SCN](../specs/scenarios-comparison.md) and [ECO](../specs/economics-investment.md) → applicable decisions and assurance. The task owns delivery state; SCN/ECO own behavior. AST is a consumer only.
- **Execution profile:** Target `feat/investment-growth-comparison` at `e4da405`. This artifact is planning only. A later executor owns implementation and synthetic verification; the caller owns queue progression and authorized merge after green required CI. No actual-use approval is implied.
- **Stop conditions:** Do not widen to operational writes or actual-event integration. If existing pinned history cannot be preserved or the working MVP-2 comparison prerequisite fails characterization, stop the dependent demonstration and report the exact failure. Do not claim real-use or empirical readiness without its separate evidence.

---

## Product Contract

### Summary

Tryb „Rozwój piekarni” pozwoli zapisać wariant, obliczyć jego wynik i porównać zapisane przebiegi. Raport pokaże, które dane i założenia odpowiadają za różnice oraz jakich wniosków nie można jeszcze potwierdzić.

### Problem Frame

Porównanie przed otwarciem nie odpowiada na pytanie o koszt i ograniczenia zmiany w działającej piekarni. Dodatkowy piec może zwiększyć zdolność wypieku, ale nie skróci oczekiwania na pracownika ani nie zagwarantuje sprzedaży. Dodatni wynik operacyjny również nie pokazuje, ile gotówki trzeba wydać przed pierwszą płatnością od odbiorcy.

### Requirements

**Warianty i kwalifikacja**

- R1. Właściciel może zdefiniować, zapisać, otworzyć i przeliczyć każdą z siedmiu rodzin: dodatkowa osoba, dodatkowa zmiana, miesiarka, retarder, piec, drugi sklep i wzrost B2B. Wersje wejść, źródła i kwalifikacje zostają przy wyniku. SCN-REQ-001/006/018/022, SCN-AC-001/005/020.
- R2. Porównanie zawiera co najmniej dwa różne technologicznie wykonalne warianty w demonstracji i zachowuje jawnie niezweryfikowany trzeci bez zaliczenia go do dwóch. Raport oddziela zdolność, wymagane i dostępne godziny, wynik finansowy i braki. Słabszy lub ujemny wynik nie dyskwalifikuje technologicznie; zdolność nie dowodzi popytu. SCN-REQ-018/019/022, SCN-AC-015/020, AST-REQ-008/AST-AC-007.

**Ekonomia**

- R3. Każdy wariant ma trzy jawne przypadki: „Pesymistyczny”, „Bazowy”, „Optymistyczny”. ECO liczy ze źródłowych wejść CAPEX, OPEX, terminowe wpływy i wydatki, saldo okresu, saldo skumulowane i próg rentowności dla wskazanego horyzontu. Różnice przychodów, wkładu, wyniku i gotówki muszą być czytelne. ECO-REQ-006/016, ECO-AC-003/012, SCN-REQ-022.
- R4. Zakres niepewności wynika z jawnych zmian założeń, nie jest przedziałem ufności, a bez podstawy jest niewyznaczony. Późniejsze wykonanie można zestawić z konkretną prognozą; bez pomiaru nie ma deklaracji empirycznej trafności. ECO-REQ-016, ECO-AC-012, SCN-REQ-022/SCN-AC-020.
- R5. Praca ma jedną podstawę kosztu i jawną alokację. Brak uzgodnienia zapasu/WIP, odtworzenia lub kosztów poza okresem ogranicza wnioski o powtarzalnej gotówce i zwrocie; brak istotnych kosztów, kosztu sprzedawcy lub obciążeń właściciela nie potwierdza celu 6 000 PLN netto. Zachowaj policzalne wyniki częściowe. ECO-REQ-001/002/006/009, ECO-AC-001/003/006/008, SCN-REQ-019.

**Dostęp i prezentacja**

- R6. Zapis, odczyt, obliczenie i porównanie są autoryzowane i walidowane po stronie serwera. Błąd, odmowa i konflikt nie dają sukcesu ani zmiany ostatniego potwierdzonego wyniku. Przeliczenie jest deterministyczne, a symulacja nie zmienia rzeczywistych receptur, partii, stanów, cen, obsady ani zamówień. SCN-REQ-001/020, SCN-AC-001/017, ECO-REQ-017/ECO-AC-013.
- R7. Polski interfejs rozróżnia pomiar, estymację, brak, błąd i poprawną liczbę, nie polegając na kolorze. Uprawniony odbiorca może prześledzić wynik do wersji wejść i źródeł bez własnego kalkulatora AST lub LLM. SCN-REQ-019/021/022, ECO-REQ-017, AST-REQ-008.

### Key Flows

- F1. Właściciel wybiera „Nowy wariant rozwoju”, rodzinę i wejścia; zapisuje rewizję, otwiera ją ponownie i przelicza. Edycja tworzy szkic, nie nowy podpis starego wyniku. Covers R1, R3, R6.
- F2. Właściciel wybiera zapisane warianty i uruchamia przebiegi, otwiera porównanie z różnicami wejść i kwalifikacji, zapisuje je i wraca do tej samej historii. Covers R2, R6, R7.
- F3. Po upływie badanego okresu uprawniony właściciel porównuje źródłowy wynik wykonania z wybranym przypiętym przebiegiem. Covers R4, R6.

### Acceptance Examples

- AE1. Covers R1, R2, R7. W demonstracji dodatkowa osoba i piec przechodzą udokumentowane sprawdzenie technologiczne; drugi sklep bez dowodu przepustowości sprzedaży pozostaje widoczny jako „Wykonalność technologiczna niezweryfikowana”. Osobna para osoba/miesiarka sprawdza kontrakt odbiorcy AST bez uruchamiania asystenta. SCN-AC-020, AST-AC-007.
- AE2. Covers R3, R4, R5. CAPEX 12 000 PLN przed rozpoczęciem trzech miesięcy, miesięczne wpływy 9 000/10 000/11 000 PLN i OPEX 8 000 PLN dają miesięczne saldo +1 000/+2 000/+3 000 PLN, końcowe −9 000/−6 000/−3 000 PLN i próg 8 000 PLN/miesiąc. Zakres miesięcznego salda to 1 000–3 000 PLN dla tych założeń. Nieznana podstawa jednego skrajnego przypadku pozostawia niepewność niewyznaczoną. ECO-AC-012.
- AE3. Covers R1, R5, R6. Ponowienie zapisu lub odczyt przypiętego porównania po zmianie ceny zachowuje dawne dane. Usunięcie najmu z nowego wariantu nie ukrywa jego znanej chronologii lub wkładu ani nie produkuje potwierdzonych netto i zwrotu. Obcy właściciel nie otrzymuje żadnej z wersji. SCN-AC-001/015/017, ECO-AC-006/013.

### Scope Boundaries

- Nie jest to bramka finansowania otwarcia. Nie dodawać optymalizatora, rzeczywistej prognozy popytu, planowania inwestycji budowlanej, symulacji fermentacji, księgowości, automatyzacji finansowania ani obsługi płatności.
- Bez modyfikacji operacyjnej i bez zbierania danych imiennych pracowników/klientów. Ręczne źródła wystarczą. DEM/OPT/B2B/AST, rzeczywiste strumienie EVT, POS i import księgowości nie blokują demonstracji.
- Nie budować globalnego rankingu: daje fałszywy wspólny werdykt dla odmiennego zakresu i braków. Powrót do tej decyzji wymaga odrębnego kontraktu kryteriów i wag. Rzeczywiste użycie i empiryczna ocena są osobnymi bramkami, nie częścią dowodu syntetycznego.

---

## Planning Contract

### Assumptions

- Planning defaults, not user-settled decisions: compare incremental effects against an explicitly named, versioned operating baseline; use nominal PLN and calendar-month reporting on a user-entered date horizon. No universal horizon, payment lag, tax burden, volume or recurring month is implied.
- Start with one shared production envelope per variant. The three economic cases may change prices, costs, sales volumes, timing and other economic drivers within it. A different roster/device/calendar or production envelope is another variant, not a financial override. Reuse an existing week as an explicit starting copy, never silently change it or infer monthly capacity from it.
- A later outcome can be manually entered as a sourced aggregate for comparison only. The demonstration uses synthetic outcome data and never labels it a real observation.

### Key Technical Decisions

- KTD1. **Add a growth-only v3 input and engine inside the existing collections.** Use a strict envelope with common `name`, family, baseline identity/source, a nested v2 operational input and a growth section. The growth run records the frozen input/publications and v3 output (v2 operating evidence plus growth economics and scoped qualifications). Dispatch by exact version in `versioned.ts`/`service.ts`; normalize publication selection and scaling through the operational input. Do not derive growth cash by adding new lines to the opening result. Existing collection fields are numeric/text discriminators and JSON bodies, so no DB migration or backfill is planned. A separate ledger/collection would duplicate ownership and history for no current requirement; an optional field on v2 would make old hashes and semantics ambiguous. The static code trace resolves this choice without a bake-off.
- KTD2. **Make accrual, payment and qualification distinct.** A growth envelope owns an explicit horizon, common comparison basis (baseline reference, PLN and gross/net treatment), and three named cases. Each case declares sourced driver values and rationale for its spread versus base. Keep separate earned sales (date, SKU/channel, units, unit price), incurred costs (date, fixed/variable, optional gross-cost subset, amount) and outlays/other cash (date, amount, flow category). Link cash allocations to accruals by stable ID per the Calendar and Settlement Contract. Keep source identity, as-of/covered period, unit and context with measured/estimated/missing evidence; explicitly sourced zero is not missing. Source notes are text, not fetched or executable links. Reject contradictions and duplicates, but allow missing evidence with reasons. Validate on server and frozen-body read, and bound dates/rows/source text before calculation using existing scenario validation/request conventions.
- KTD3. **ECO owns the arithmetic and dependent nulls.** Use the exact decimal/rational helpers in `src/features/economics-investment/money.ts`; round ordinary display to grosz, and round required break-even revenue up to grosz without using rounded intermediates. Revenue is earned price × sold quantity, not receipts or production. Show gross margin on the named subset, contribution after variable costs, fixed costs and operating result, with unit, batch, labor-hour and bottleneck-minute ratios only where their matching denominator is known and positive. OPEX is incurred operating cost; cash buckets sum paid receipts less paid OPEX, CAPEX and signed other flows. Classify deposits and initial stock separately from equipment CAPEX and consumed OPEX. Opening and subsequent replenishment are distinct lines; link working-capital reconciliation to the pinned week’s WIP, replenishment and outside-period work. Apply the existing ECO allocation and monthly qualification to the corresponding basis; a costed roster and allocated labor cannot charge twice. An explicit no-change/none evidence entry can close a category, not an empty field. Unreconciled boundaries do not suppress a known dated ledger subtotal, but block dependent claims about surplus, repeatability or payback. Keep owner economic labor, withdrawals and taxes distinct and do not infer owner net from growth cash. Never include sunk baseline costs or opening-surplus totals twice.
- KTD4. **Pin disjoint comparison modes through the existing protocol.** Keep manifest v1/engine v2 byte-compatible. A growth manifest v2 pins only exact engine-v3 run IDs, scenario keys (one run per distinct variant), revision IDs/numbers and input fingerprints, in chosen order; growth and opening runs cannot mix. Extend `readPinnedRun`, collection create-hook and reopen checks together, including body/revision/engine/fingerprint consistency and relationship order; reauthorize each run, revision and publication edge. The report reads stored runs, not latest revisions or today’s calculator. Reuse owner append context, optimistic revision, idempotency keys and transactions. Same key and same command replay; mismatched content conflicts. Separate prepare and save, so a failed comparison may leave valid previously prepared runs but never a partial manifest. Editing resets intent; ambiguous persistence failure keeps the same key. No new public consumer API: keep typed read projection with source IDs/version and qualification for later AST work.
- KTD5. **Compute two different thresholds without conflating them.** For each case and operating month, break-even revenue at the stated mix and variable-cost behavior is fixed OPEX divided by contribution margin rate (`(revenue − variable OPEX) / revenue`), or fixed OPEX directly for explicitly all-fixed costs. Source the mix and constant-ratio assumption; if the basis is missing or contradictory, return „Nie wyznaczono”. With a known nonpositive contribution rate and positive fixed budget, return „Brak skończonego progu”; a known zero fixed budget with nonnegative contribution has a zero threshold. Do not compare this threshold with production capacity in PLN unless the same sourced mix/price and eligible quantities support it. Show dated cumulative CAPEX recovery separately per the Calendar and Settlement Contract, not the MVP-2 simple-payback ratio. Distinguish no CAPEX, no recovery in horizon, and not determinable. Use end-of-day netting for same-day events. Calculate per-case values first; take min/max across all three for aligned qualified metrics with documented driver bounds, even if labels are not numerical order. A missing basis or nonnumeric endpoint makes that metric’s range unavailable, not zero or a confidence interval.
- KTD6. **Use proved scope, not a free-form feasibility flag.** Reuse `evaluateWeek` and weekly stock readiness for the pinned operating input. Compare case-specific planned units and due dates by SKU/channel to sourced sale-ready allocations and repeat calendar (including shifts, WIP and stock) without allocating the same units twice. Require source-backed family constraints below and attributable labor by role. Distinguish explicit constraint breach from evidence gap with typed reasons, not text parsing or missing=unbounded. A case passes only its named schedule, capacity and coverage checks. A variant counts as feasible in the demonstration when all three cases pass; label the scope and list per-case outcomes regardless of finance. Comparisons show valid partial numbers and an explicit feasible count; allow selecting v3 runs with missing evidence. Only offer numeric deltas for matching period, measure, unit, case, tax and baseline basis when both values are qualified; for three-plus display columns and omit a single aggregate delta.
- KTD7. **Compare later observations without rewriting forecasts.** Provide a transient owner-only comparison form on pinned growth history. Submit an aggregate with selected run/case and metric, unit, matching period/baseline/basis, source, measurement date and actual/synthetic classification. Reauthorize the pinned run; ECO returns observed minus forecast and whether the observation falls inside the saved scenario range where it exists. Incompatible, missing, pre-period or unauthorized input yields no accuracy claim. Do not persist the entered observation or attach it to any actual domain record in this increment. A compatible source comparison is a single observation, not statistical validation.

### Family Evidence

Each family has editable typed source-backed constraints and changes to the common operating envelope. Missing evidence is a valid saved state under KTD6. Examples are not defaults or limitations on what the owner may enter.

| Family label | Evidence to model in the variant | Example economic inputs |
|---|---|---|
| Dodatkowa osoba | Anonymous role/count, skills, availability and operation allocation; new time evidence if staffing changes a task | Onboarding outlay if any, wage and role cost basis |
| Dodatkowa zmiana | Shift dates/slots, crew, handoff and overnight equipment coverage | Incremental labor, utilities, cleaning |
| Miesiarka | Model, capacity/unit, setup/cleaning, batch context and sourced duration | Equipment/installation, energy/service |
| Retarder | Capacity/unit, occupancy slots, handoff and sourced technological window | Equipment/installation, electricity/service |
| Piec | Chamber/slot capacity, bake/turnaround data for each relevant load, downstream readiness | Equipment/installation, energy/service |
| Drugi sklep | Store allocation, source-backed transfer time/window and staffed sales capacity; no reuse of first-store units | Fit-out, deposit, rent, selling staff, transfer cash |
| Wzrost B2B | Order-size and due-window assumptions, ready/pack/dispatch capacity, and source-backed payment terms; no live orders | Packing and delivery OPEX, dated receivables, outlays if any |

### Calendar and Settlement Contract

- KTD2 uses three ordered local calendar dates: assessment start, operating start and assessment end. Dates before operating start belong to the opening bucket; no operating break-even is reported there. Assign later dates to their intersecting calendar months and label partial months as partial. Use date-only comparison for cash (no browser timezone conversion); use the existing timestamp and availability checks for the operational week. A payment expected after assessment end is listed but excluded from in-horizon cash. A known unpaid amount or a missing date never becomes an invented on-time receipt.
- For KTD6, each planned service day has a sourced mapping to a validated day/profile from the pinned week. Map slots by local day and time; an exception, uncovered day, overnight overlap or unreconciled opening/closing commitment cannot inherit a pass from another day. Consume lot/profile quantities once per mapped day, roll forward only explicitly reconciled carryover, and check sale/dispatch due times against readiness and usable windows. Allocate each case independently. A missing calendar mapping leaves that case unverified; a complete mapping with an explicit quantity shortfall fails the case. This is coverage of a supplied schedule, not a calendar generator or solver.
- Keep one source sales/cost line per accrual, with zero or more dated cash allocations beneath it. Multiple installments never duplicate sold units, earned revenue or incurred cost. A known not-yet-settled remainder is disclosed; an unexplained difference leaves dependent cash incomplete while retaining known receipts. Costs, transfers and equipment cash use distinct classifications; corrections or credits use a separately identified reversing item with source rather than a negative sold quantity. The baseline identifier is an immutable cited input (description, version, period and basis), not a mutable live lookup or an implicit subtraction.
- For KTD5, label cumulative recovery as the first crossing after the final scheduled in-horizon CAPEX payment. Carry the subsequent cumulative sequence and disclose any later drop below zero. This is a timed result on the stated horizon, not a sustained-payout or funding claim.

### High-Level Technical Design

```mermaid
flowchart TB
  UI[Protected scenario workspace] --> SCN[SCN actions and version dispatch]
  SCN --> DB[Owner-scoped immutable revisions runs comparisons]
  SCN --> OPS[Existing process and stock evaluation]
  SCN --> ECO[Growth economics]
  OPS --> SCN
  ECO --> SCN
  DB --> CMP[Authorized pinned projection]
  CMP --> UI
```

```mermaid
sequenceDiagram
  actor Owner
  participant Action
  participant History
  Owner->>Action: Save validated draft with expected revision
  Action->>History: Append revision and freeze sources
  Owner->>Action: Run exact saved revision
  Action->>History: Append qualified immutable result
  Owner->>Action: Pin distinct runs
  Action->>History: Verify all edges and commit manifest
  Owner->>Action: Reopen by comparison key
  Action->>History: Reauthorize and read pinned records
  Action-->>Owner: Same comparison or explicit failure
```

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Saved: confirmed save
  Saved --> Run: confirmed calculation
  Run --> Pinned: comparison confirmed
  Run --> Draft: edit without replacing run
  Draft --> Draft: invalid or unconfirmed write
  Saved --> Saved: run failure
  Run --> Run: comparison failure
  Pinned --> Pinned: authorized reopen
```

```mermaid
flowchart TB
  INPUT[Parse sources and calendars] --> OPS[Run process and stock checks]
  INPUT --> MONEY[Earned and incurred entries plus dated settlements]
  OPS --> CHECK{Breach or evidence gap?}
  CHECK --> QUAL[Per-case feasibility and reasons]
  MONEY --> TOTALS[Monthly and cumulative metrics]
  TOTALS --> BASIS{Qualified bounds and common basis?}
  BASIS --> RANGE[Range or explicit unavailable reason]
  QUAL --> REPORT[Pinned partial or complete report]
  RANGE --> REPORT
```

- **Mode sketch:** opening v1 → existing opening engine and report; opening v2 → existing week/month/investment report and manifest v1; growth v3 → growth report and manifest v2. A mismatch fails closed before projection. F3 takes a pinned metric and aggregate evidence and returns only a transient comparison, without a write.
- **Screen sketch:** scenario page shows variant family and saved revision first, then operational inputs and three labelled case panels, then run results; pinned comparison shows variant identity and qualifications first, matched-case metrics next, and expandable source rows plus the observation form last.

### Sources and Implementation Constraints

- `package.json` and the target worktree’s `docs/index.md` describe the code at this base: Next.js App Router, React 19, Payload with SQLite, Zod, TanStack Query, XState and Vitest. The older stack note in `AGENTS.md` does not match the manifest or scenario routes. Extend current code rather than migrating runtime or adding libraries.
- `src/features/investment-scenarios/service.ts` validates, reads publications, appends revisions/runs and reports after commit; `comparison-service.ts` currently accepts only engine v2, and the `scenario-comparisons` hook also checks the v1 envelope. `comparison.actions.ts` filters v2 options; `components/ScenarioWorkspace.tsx` chooses v2 editors and saved comparison IDs. These boundaries all need explicit growth handling, not a cosmetic dropdown.
- `src/features/investment-scenarios/evaluate-v2.ts` calls process, stock and ECO in sequence; `comparison.ts` diffs sourced inputs and suppresses deltas for mismatched basis. Neither calculates dated growth cash. Preserve these behaviors and reuse the seams.
- [DEC-001](../decisions.md#dec-001) is accepted for dependent masses; retain published precision. Open DEC-002 is irrelevant without a durable operational event stream. DEC-004/005 are irrelevant without B2B intake reconciliation or order fulfillment writes. `docs/design-system.md` and `docs/engineering-assurance.md` govern UI and controls. TASK-INV-005's working comparison prerequisite has source at base and [historical synthetic DB, built HTTP and browser evidence](../verification/mvp-two.md#pipeline-browser-result-pass). This is sufficient to plan/start; rerun the characterization during implementation before relying on it for the growth demonstration. It is not proof of green hosted CI or the current checkout's runtime.

---

## Implementation Units

### U1. Define growth input and operational evidence

**Goal:** Validate all seven variant shapes and produce scoped operational evidence for the three cases.

**Requirements:** R1, R2, R5, R6; F1; AE1.

**Dependencies:** Existing v2 process/stock inputs and recipe publication contracts.

**Files:** Add `src/features/investment-scenarios/schema-growth.ts`, `src/features/investment-scenarios/growth-feasibility.ts`, `src/features/investment-scenarios/growth-schema.test.ts`, `src/features/investment-scenarios/growth-feasibility.test.ts`. Read `src/features/investment-scenarios/schema-v2.ts`, `src/features/process-execution/week.ts`, `src/features/stock-inventory/recipe-coverage.ts`.

**Approach:** Model KTD1/2/6 and the family table. Reuse v2 operational constraints and add a typed SCN projection for period/calendar coverage and family evidence. Keep operation failures separate from downstream dispatch, store and payment assumptions. If PRC/STK result categories cannot distinguish violated from missing for a reused constraint, expose the smallest typed evidence at the owner; do not infer it from localized messages.

**Patterns to follow:** Sourced units and strict schemas in `schema-v2.ts`; PRC window checks and stock allocations.

**Test scenarios:**

- Round-trip one valid draft per family and preserve source identity/date/context, the three unique labels and explicit zero.
- Reject duplicate case/row IDs, impossible dates, unsupported units, negative quantities and contradictory allocations. Accept explicit missing capacity and report it distinctly from structural validation failure.
- Covers AE1. Qualify people and oven when ready quantities cover the high case; make second-store missing staffed sales limit unverified despite a positive ledger. Double allocation of ready stock fails the affected case.
- Covers SCN-AC-005. Copy 30 minutes from 20 kg/two people/mixer X to one person/mixer Y; require an explicit sourced estimate or mark it missing, never scale the time automatically.

**Verification:** Each family survives a boundary round-trip and missing evidence never becomes an evidenced pass.

### U2. Calculate and qualify growth economics

**Goal:** Produce reproducible, source-linked finance, uncertainty and later-observation results.

**Requirements:** R3–R5; F3; AE2.

**Dependencies:** U1.

**Files:** Add `src/features/economics-investment/growth.ts`, `src/features/economics-investment/growth.test.ts`. Reuse `src/features/economics-investment/money.ts`, `src/features/economics-investment/evaluate.ts`, `src/features/economics-investment/month.ts`.

**Approach:** Implement KTD2/3/5/7 as pure ECO calculations. Return qualifications and relevant input IDs alongside each result. Keep the existing ECO evaluation as owner of allocations and denominators for its input basis; adapt growth costs explicitly rather than reusing a total from an incompatible week. Wire one report case at a time; calculate the assumption envelope only after aligning the cases.

**Patterns to follow:** ECO exact rational helpers and qualified outputs; no LLM output, duplicate economics in SCN, or client arithmetic.

**Test scenarios:**

- Covers AE2. Assert all three monthly values, CAPEX opening bucket, cumulative end values, threshold and assumption-only ranges. Remove the optimistic driver source and retain other computable results without a range.
- A 1 000 PLN invoice earned in month 1 with 400 PLN paid in month 1 and 600 PLN in month 3 creates 1 000 PLN revenue once and the two separate cash amounts. Move the second payment after the horizon; disclose it and keep it outside month 3. Remove its date; retain the known 400 PLN cash component but leave the dependent total unverified. Count equipment and independent replenishment once each; do not report an operating threshold for the opening bucket. Verify same-day netting and recovery after the final in-horizon CAPEX payment.
- Covers ECO-AC-001/003/006/008. Thirty minutes at 60 PLN/h allocated 50/50 costs 15 + 15 PLN once; unallocated labor reports a gap. Known 200/60/40/50 inputs yield 140 gross margin, 100 contribution and 50 operating result on the stated basis. Preserve 50 PLN of independently known cash from 180−130. Missing rent/tax/owner charges blocks dependent net conclusions; 10 kg WIP and incomplete replacement cannot qualify repeatability. Source 4 kg external replacement and the 36 PLN preparation once to allow requalification only when timing and remaining costs are known.
- Verify fixed-only, mixed-cost, zero/nonpositive margin, missing basis and exact rounding edges. Suppress ratios for zero or unknown denominator. A base-case result outside the labelled extreme pair remains included in the observed min/max of all three.
- A later same-basis synthetic result of 1 500 PLN against a saved base of 2 000 PLN yields −500 PLN and in-range for 1 000–3 000 PLN. A different period/basis or pre-period date has no comparison. Synthetic observation is still labelled synthetic.

**Verification:** Canonical numeric examples and edge scenarios assert both values and their scope/qualification.

### U3. Save, run and pin growth history without changing opening history

**Goal:** Use the same owner boundary and recovery protocol for a new versioned result.

**Requirements:** R1, R2, R4, R6, R7; F1–F3; AE3.

**Dependencies:** U1, U2, existing TASK-INV-005 comparison path.

**Files:** Modify `src/features/investment-scenarios/versioned.ts`, `src/features/investment-scenarios/service.ts`, `src/features/investment-scenarios/scenario.actions.ts`, `src/features/investment-scenarios/comparison.ts`, `src/features/investment-scenarios/comparison-service.ts`, `src/features/investment-scenarios/comparison.actions.ts`, `src/collections/scenario-comparisons.ts`; keep `src/collections/investment-scenarios.ts` policy. Add `src/features/investment-scenarios/evaluate-growth.ts`; extend `src/features/investment-scenarios/versioning.test.ts`, `src/features/investment-scenarios/comparison.test.ts`, `src/tests/investment-scenarios.integration.test.ts`, `src/tests/fixtures/scenario-restore-readback.ts`.

**Execution note:** Characterize v1/v2 history and manifest v1 first; keep unchanged receipts alongside v3 proof.

**Approach:** Apply KTD1/4 to service, action and collection-hook schemas together. Include the version and ordered dispositions in the read projection. Derive v3 membership server-side, do not accept computed reports, identity, eligibility or ownership from the browser. Gate F3 through the protected pinned read and return only the derived result. Ensure append errors, unsupported versions and mismatched relations fail closed in Polish without protected details. Use already-migrated SQLite, not a new migration by default.

**Patterns to follow:** Existing explicit Local API actor, transaction helper, immutable collections and canonical fingerprint handling.

**Test scenarios:**

- Covers AE3. Save/reopen/re-run all source JSON and outcomes; open pinned growth history after revising inputs, and reopen old v1/v2 records and manifest v1 byte-for-byte unchanged. Reorder or tamper with a pinned relationship, hash or engine tag; deny projection.
- Reject cross-owner or wrong-role selections and direct writes. Validate authorization on every action and read edge including observation. Matching command replay returns one row; altered replay conflicts; concurrent stale revisions cannot overwrite history.
- Failure during append or commit leaves no partial revision/run/manifest for that operation. A failed manifest still allows reusing the explicitly prepared runs. Isolated backup/restore and separate-process readback reopen exact pinned v2 and v3 lineage and confirm replay. Actual-domain tables with seeded rows are unchanged.
- Show three distinct growth runs together even with missing rent/technology. Reject duplicate scenario key and mixed opening/growth selections. Suppress delta on different tax/horizon/baseline while keeping numbers and reasons. A source-only change has a distinct diff.

**Verification:** Isolated DB proof demonstrates append-only version compatibility, restore, owner filtering and mutation isolation.

### U4. Add Polish growth editing and comparison views

**Goal:** Let an owner complete F1–F3 in the same workspace without seeing a stale run as current.

**Requirements:** R1–R7; F1–F3; AE1–AE3.

**Dependencies:** U1–U3.

**Files:** Add `src/features/investment-scenarios/components/ScenarioGrowthInputs.tsx`, `src/features/investment-scenarios/components/ScenarioGrowthReport.tsx`, `src/features/investment-scenarios/components/ScenarioGrowthInputs.test.tsx`. Extend `src/features/investment-scenarios/components/ScenarioWorkspace.tsx`, `src/features/investment-scenarios/components/ScenarioComparison.tsx`, `src/features/investment-scenarios/components/ScenarioWorkspace.module.css`, `src/features/investment-scenarios/components/ScenarioWorkspace.test.tsx`, `src/features/investment-scenarios/components/ScenarioComparison.test.tsx`, `src/app/(app)/investment-scenarios/page.tsx`, `src/app/(app)/investment-scenarios/[scenarioKey]/page.tsx`, `src/app/(app)/investment-scenarios/comparisons/[comparisonKey]/page.tsx` as needed.

**Approach:** Offer explicit growth creation and optional copy of saved v2 operational inputs into a new scenario key; reuse week form pieces, not opening economics in the growth form. Follow the screen sketch and KTD6. Use Polish date/PLN display, source status text, semantic table headers or labelled stacked cards, unique input IDs, focused error summary and per-field messages. Keep XState lifecycle plus existing stale-response/denial cleanup, including expired session/logout; use CSS Modules, shared components/tokens and custom-media breakpoints. Pinned mode is read-only except the transient F3 form.

**Patterns to follow:** Existing `ScenarioWorkspace`, `ScenarioComparison`, `ScenarioWeekInputs`, and `docs/design-system.md#ui-accessibility`.

**Test scenarios:**

- Choose each family, edit a meaningful constraint, save and reopen the same form with its three labels and source notes; opening variant creation and upgrade remain available.
- Covers AE1–AE3. In a saved comparison read two feasible variants and the missing explanation for the third. Expand source/date and cases via keyboard; no stale labels after editing. Show stale-write conflict, missing cost and insufficient evidence in text. Receive a delayed success after denial/logout and do not restore sensitive state.
- On phone, tablet and desktop/zoom, navigate fields and comparisons with keyboard/touch, focus visible; contrast and meaning survive reduced motion or no color. Confirm readable time rows and names, not horizontal clipping of the decision summary.

**Verification:** Owner completes the protected create → run → pin → reopen flow and can inspect reasons and provenance with a keyboard on the built app.

### U5. Establish synthetic acceptance and delivery evidence

**Goal:** Prove the bounded task without asserting real readiness or making TASK-INV-005 complete by implication.

**Requirements:** R1–R7; AE1–AE3; consumer-compatibility of AST-AC-007.

**Dependencies:** U2–U4.

**Files:** Add `src/tests/fixtures/investment-growth.ts` and `docs/verification/investment-growth.md`; extend `src/tests/investment-scenarios.integration.test.ts`, `scripts/investment-scenarios-smoke.ts`, `docs/architecture/investment-scenarios.md`, `docs/index.md`, and the evidence section of `docs/projects/investment-scenarios.md` when results exist.

**Approach:** Build the fixture below on top of existing synthetic recipe/publication, process, stock, owner and restore patterns. Maintain an ASS risk/evidence table for commercial amounts, scenario and publication ownership, replay and personal-data minimization. Map the exact task REQ/AC to results, SHA and environment. Document that unavailability means stop interpreting the last result as current; retain the exact delivered evidence and rollback boundary. Use sanitized artifacts, no real quotes, credentials or identities.

**Test scenarios:**

- Covers AE1/AE2. On disposable SQLite with the built app, create and reopen three growth variants, run each, save/pin comparison and reopen after new input revision. Assert A and B feasible under the fixture conditions, C explicitly unverified, B numeric oracle, and full visibility of source differences. Separately verify A/mixer through the read projection without implementing AST.
- Covers AE3. Verify approved role and anonymous/wrong/foreign owner access paths, preserved MVP-2 pinned behavior and actual-domain isolation on a nonempty synthetic baseline, plus restored readback before claiming recovery evidence.

**Verification:** Attach actual integration, built-smoke and browser evidence separately from planned checks and actual-use approvals.

---

## Verification Contract

### Synthetic Evidence Design

Use Q1 2027 for illustration, with CAPEX dated 2026-12-31 in the explicit opening bucket, and report calendar-month cash for January–March. List 20 selected service days per month inside the source calendar, not a blanket 4-week multiplier. All values below are **synthetic input agreements**, not observed prices, productivity, orders or demand. Make numeric and open-ended sources inspectable (e.g. `SYN-A-CREW-v1`, `SYN-B-OVEN-v1`, `SYN-B-QUOTE-v1`, `SYN-Q1-SALES-v1`, `SYN-Q1-WIP-v1`) with frozen dates, recipe versions, load, staffing and conditions. Source the case-dependent volumes, prices and known explicit zeros per KTD2.

| Variant | Operational oracle | Financial fixture/oracle |
|---|---|---|
| A · Dodatkowa osoba | Synthetic staffing adds a second qualified baker slot. On each selected day ready capacity 25 units: two 12/13-unit loads, verified mixing and ready dates, shared oven slots nonoverlapping, 40 min of assigned prep divided by roles and documented selling window. Peak case 25 units/day fits. | Explicit 0 PLN CAPEX. 20/22/25 units/day × 20 days × 20 PLN = 8 000/8 800/10 000 PLN receipts monthly. Fixed OPEX 9 000 PLN includes the additional role cost once. Monthly cash −1 000/−200/+1 000 PLN; threshold 9 000 PLN. A remains feasible despite negative base cash. |
| B · Piec | Synthetic additional chamber covers distinct ready lots 15+15 units/day, validated chamber slots, crew availability, technological windows and on-time sale stock. Peak 27.5 units/day on average is represented as whole-unit days (ten × 27 and ten × 28) below the daily cap. | 12 000 PLN equipment CAPEX at opening. Per month 450/500/550 sold units × 20 PLN, accrued and paid in the same month, 8 000 PLN fixed OPEX paid at month-end. Reproduce AE2 and no cumulative recovery by horizon end. |
| C · Drugi sklep | Source sets planned transfer/ready quantities but explicitly lacks staffed sales capacity and permitted transfer window; these gaps cannot pass KTD6. | Source fitting-out and transfer expenses, leave rent unknown; show known entries and dependent blocked outputs. Keep C visible in A/B/C comparison and count only A/B. |

For A and B, use illustrative month-end settlement dates for receipts and known costs, known explicit zero/minimal opening WIP impact with documented replenishment and out-of-week work treatment, same incremental baseline/tax basis, and source-backed per-day coverage. Pin a passing mixer fixture by supplying its capacity, installation/cost and batch timing context for the separate AST compatibility example. For a dated cash regression, move one B receipt after its earned month while keeping the accounting amount unchanged. For later observation regression, use the synthetic aggregate in U2; absence of any later real measurements is a release/evidence limitation, not failure of the synthetic flow.

### Future Checks

- Use the repository manifest checks: lockfile installation, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:integration`, `npm run build`, and `npm run security`. `npm run test:scenarios` is the focused SQLite suite; `npm run test:scenarios:production` is the post-build authenticated smoke. Use explicit disposable test targets per `docs/architecture/investment-scenarios.md` and verify no implicit default/reset. No test has been executed by this plan.
- Collect browser evidence for F1–F3 and the UI scenarios in U4. Built smoke, SQLite tests and browser evidence are distinct receipts. Record exact SHA, date, environment and command/outcome in `docs/verification/investment-growth.md`, including omissions or failed runs. Verify existing TASK-INV-005 comparison behavior as a prerequisite, not its historical completion metadata.
- Engineering assurance: owner administrator may edit/run/pin/read their data; other users cannot read or append it. Browser actions and REST remain untrusted. Feature implementer owns regression evidence for actor/identity, validation and integrity; repository operator owns backup/restore and confirms targets; business/release owner assesses actual-use data and approves release. Cover stale client/ambiguous commit by U3 replay, source/fingerprint mismatch by U3 restore/readback, and disclosure by U3/U4 denials and sanitized logs. Review these risks at implementation and again before any actual-data release; do not set RPO/RTO or retained personal-data policy from fixtures.

---

## Definition of Done

- All U1–U5 verification outcomes have evidence; R1–R7 and TASK-INV-006’s canonical ACs trace to actual checks. The seven-family form, two qualified variants, visible third, three case calculations and later-observation limitation are demonstrable end to end.
- Existing opening history and comparisons remain intact. Isolation, denied paths, idempotency, exact source replay and independent restore are verified on synthetic targets. Remove abandoned attempts and temporary artifacts; do not add packages or migrate historical records without a new evidenced need.
- Required CI is green before caller-owned merge. P0 actual accounts/data, applicable P1/P2, and later same-basis measured execution remain separate from this synthetic result. Until those applicable gates close, do not claim empirical accuracy, real capacity, regulatory approval or actual-data readiness.
