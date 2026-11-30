---
title: Sales CSV Admission Preview - Plan
type: feat
date: 2026-11-30
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Sales CSV Admission Preview - Plan

## Goal Capsule

- **Objective:** Administrator rozpoznaje błędne i powtórzone pozycje sprzedaży przed ręcznym uzgodnieniem danych.
- **Means:** Browser-local admission preview using KoPieC CSVv1 and an administrator-only publication metadata action (KTD1–KTD3).
- **Authority:** `docs/product-plan.md` → `docs/projects/operational-balances.md#task-ops-001` → `docs/specs/sales-returns.md` and referenced STK/REC rules → `docs/engineering-assurance.md` and `docs/design-system.md`. This plan narrows delivery, never canonical behavior.
- **Baseline:** fetched `origin/main` is PR57 squash merge `193bdd0c1ef4486d37b1f11ce811765248d99840`; its tracked tree matches inspected source HEAD `130f40f` (the commit identities differ after squash). The manifest installs Next 16.4.6, Payload 3.94.2, React 19.3.1 and Zod 4; use this existing application architecture despite stale stack wording in the agent entry.
- **Execution profile:** One bounded vertical increment, U1 → U2 → U3. An implementing engineer owns implementation and evidence; the repository owner owns release approval. Shipping requires separate authority.
- **Stop conditions:** A requirement for durable transactions, source-specific POS claims, mass/events, or broader role access requires rescoping. No supplied real POS is a prerequisite for the synthetic contract preview.

---

## Product Contract

### Summary

Administrator otwiera `/operational-balances`, wczytuje lokalny CSV, jawnie mapuje SKU na opublikowaną recepturę i widzi kwalifikację każdej pozycji oraz sumy dopuszczone do podglądu.
Widok stale pokazuje „Podgląd — nie zapisuje transakcji”.

### Problem Frame

Ręczne uzgadnianie plików sprzedaży wymaga znalezienia nieznanych SKU, duplikatów i sprzecznych pozycji oraz ponownego sprawdzenia rabatów.
Nie dostarczono rzeczywistego eksportu POS, więc zgodność z konkretnym dostawcą pozostaje niezweryfikowana.
Hipoteza biznesowa: jawna lista przyczyn ograniczy czas ponownego sprawdzania tych samych pozycji.

### Requirements

**Source and admission**

- R1. Jedyny obsługiwany kontrakt to **KoPieC CSVv1 — gross sale-line**, opisany w `docs/formats/kopiec-sales-csv-v1.md` z syntetycznym przykładem `docs/examples/kopiec-sales-csv-v1.csv`; nie jest to deklaracja zgodności z eksportem POS.
- R2. Każda pozycja zawiera `source,lineId,sourceSku,location,occurredAt,quantity,unit,unitPricePLN,discountPercent,channel,basis`; strefa IANA zakładu jest jawnym wymaganym wejściem podglądu, a `occurredAt` zawiera lokalną datę/czas z sekundami i offsetem `±HH:MM` zgodnym ze strefą dla tej chwili.
- R3. Operator jawnie mapuje parę `(source,sourceSku)` na niezmienną tożsamość publikacji receptury z listy dopuszczonej przez serwer; nazwa jest wyłącznie etykietą, nigdy dopasowaniem. Brak mapowania, nieznane SKU lub wskazanie spoza listy publikacji wyklucza pozycję z sum z czytelną przyczyną.
- R4. Dopuszczone są dodatnie całkowite sztuki (`unit=piece`), nieujemna cena PLN z maksymalnie dwoma miejscami dziesiętnymi, rabat 0–100% z maksymalnie dwoma miejscami oraz `channel=retail|b2b`, `basis=gross`. Błędny czas/strefa/offset, brak jednostki, błędna kwota i `basis=net` są błędami; nie odtwarzać wydań brutto z netto ani nie interpretować ujemnej sprzedaży jako refundu.
- R5. Tożsamość pozycji to dokładna para `(source,lineId)` w bieżącym pliku. Identyczne treści liczą się raz, a powtórzone wiersze mają status powtórzenia; każda różnica treści tej samej tożsamości oznacza konflikt całej grupy i wyklucza wszystkie jej wiersze z sum niezależnie od kolejności, także gdy sprzeczny wiersz jest błędny.

**Presentation and confidentiality**

- R6. Każdy parsowalny wiersz pokazuje numer rekordu, tożsamość, status i wszystkie istotne przyczyny; błędy struktury całego pliku blokują obliczenia. Sumy obejmują wyłącznie dopuszczone unikalne pozycje i pokazują liczbę wydanych sztuk brutto oraz przychód brutto po rabacie, nie kwotę netto VAT.
- R7. CSV, mapowania i wyniki istnieją tylko w pamięci bieżącego widoku klienta; ponowny wybór pliku zastępuje poprzedni zestaw, a wyczyszczenie lub odmontowanie usuwa stan. Brak przesyłania CSV na serwer, local/sessionStorage, logów surowych danych, zapisu transakcji i komunikatu powodzenia importu.
- R8. Wyłącznie uwierzytelniony `administrator` uzyskuje obszar roboczy i jego akcję metadanych; anonimowy, `editor` i `baker` otrzymują odmowę po stronie serwera bez metadanych. Akcja zwraca tylko identyfikatory publikacji, wersję i nazwę, bez pełnych receptur, szkiców, klientów i danych kont.
- R9. Widok ma polskie etykiety, jawne ograniczenia podglądu, stany ładowania/błędu/braku publikacji/braku pliku, obsługę klawiatury i czytelne statusy niezależne od koloru; używa istniejących tokenów i komponentów.

### Acceptance Examples

- AE1. Covers R2–R6; preview-only subset of SAL-AC-001: P/7, CH, sklep A, `2026-11-30T10:00:00+01:00`, Europe/Warsaw, 3 piece, 20.00 PLN, 10%, retail, gross po jawnym mapowaniu daje 3 sztuki i 54.00 PLN. Identyczny wiersz liczy się raz; zastąpienie pliku tym samym plikiem nie kumuluje wyników.
- AE2. Covers R5: P/7 z ilościami 3 i 4, w dowolnej kolejności oraz z trzecią kopią pierwszego wiersza, daje konflikt wszystkich trzech i zero wkładu grupy do sum.
- AE3. Covers R3–R4: nieznane/niemapped SKU, nieistniejąca publikacja, `kg`, `net`, brak offsetu lub wiosenna nieistniejąca godzina pozostają wykluczone z konkretnymi przyczynami.
- AE4. Covers R6–R8; preview-only subset of SAL-AC-006: administrator widzi bezklientowe metadane, pozostałe role i anonimowy nie uzyskują ich przez bezpośrednią akcję ani stronę. Błąd metadanych nie jest pustą listą ani sukcesem; nie działa żaden zapis importu.
- AE5. Covers R4/R6: 3 × 0.05 PLN z rabatem 10% daje 0.14 PLN po zaokrągleniu całej pozycji; dwa niezależne takie wiersze dają 0.28 PLN.

### Scope Boundaries and Canonical Coverage

`TASK-OPS-001` currently says `not-started`; implementation must change only that task's delivery account to `in-progress`, recording this partial preview and remaining work. The planner does not change delivery state.

| Canonical owner | Increment coverage | Explicit limitation |
|---|---|---|
| SAL-REQ-001 / SAL-AC-001 | R1–R4, R6; AE1/AE3 | Admission preview only; no saved sale or refund |
| SAL-REQ-002 / SAL-AC-001 | R5/R7; AE2 | Within-file classification, not durable idempotency across imports |
| SAL-REQ-003 / SAL-AC-002 | R4 rejects unsupported net | No gross/net reconciliation, physical return or refund |
| SAL-REQ-008 / SAL-AC-006 | R7–R9; AE4 | New metadata/preview surfaces only; not full report/import AC |
| REC-REQ-001 | R3/R8 | Frozen publication identity; no live-name linkage |
| STK-REQ-001/002/004 | Boundary only | No stock admission, movements, unit conversion or balance evidence |

#### Deferred to Follow-Up Work

Durable source admission, cross-session deduplication, correction history, refunds, physical returns, stock/movements/FEFO, availability, opening balances, weekly/hourly reporting and source completeness remain canonical OPS work.
SAL-REQ-004–007 and SAL-AC-002–005 are not completed here.
DEC-001 persistent mass and DEC-002 stream semantics are unused by this increment.

Considered and not built: a generic import framework, CSV export, parser package, worker infrastructure and a new role system; the bounded local preview has no current need for these mechanisms.
No report, stock, demand, VAT reconciliation or real-data release approval is inferred from preview totals.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Keep the analyzer pure and client-local.** Separate CSV tokenization, row schema and whole-file analysis under `src/features/operational-balances/`; React owns only session state. This follows R7 and avoids a server ingestion boundary before a real source exists. A custom bounded parser is more work than a package but honors the no-package directive; malformed grammar must fail visibly rather than guess.
- KTD2. **Use a dedicated authorized metadata action.** Follow authentication in `src/features/production-plans/plan.actions.ts`, but do not reuse its broader planner authorization or snapshot-rich workspace response. Authenticate from request headers, require administrator before querying, and pass actor plus `overrideAccess: false`, depth zero to Payload. Build an explicit validated DTO from publications only; do not send snapshots. The server page invokes the same boundary before rendering the client workspace; direct action calls repeat authorization. Next's current data-security documentation confirms render gating alone is insufficient and action return values are serialized.
- KTD3. **Use exact integer arithmetic with line-level rounding.** Parse decimal strings into integer cents and percentage basis points without floating-point money. Compute quantity × price cents × (10000 − discount basis points), divide by 10000 and round half-up once per line. Use bigint internally and display decimal strings, summing rounded accepted lines. Guard quantity and displayed totals against unsupported numeric ranges rather than coercing overflow.
- KTD4. **Classify whole identity groups before totaling.** Compare the ordered decoded source field tuples, ignoring CSV quoting and line-ending representation only; do not normalize identifier case or numeric spellings into equivalence. First identify all groups, flag differing tuples, then validate/map eligible single-content groups. Invalid but identifiable rows participate in conflict detection; missing identity is an ordinary row error. This prevents first-row-wins accounting (R5).
- KTD5. **Reuse the temporal validation pattern without runtime coupling.** `src/features/production-plans/deadline.ts` demonstrates local/zone/offset roundtrip validation with Intl and Zod. Apply the same check in the new schema with sales-specific Polish copy; no production deadline or event is created.

### Assumptions

These are explicit, unvalidated planning defaults, not claims about a supplied POS:

- CSVv1 uses UTF-8, comma separator, double-quote escaping, one optional leading BOM and LF/CRLF record endings; quoted commas, newlines and doubled quotes are supported. Headers are the exact R2 names in any order, each once; extra headers are rejected to keep customer fields outside the contract. Blank trailing lines are ignored, blank interior records are errors, and malformed quotes or inconsistent column counts invalidate the file.
- Limit input to 1 MiB UTF-8 and 5,000 data records, including duplicates/errors; enforce bytes before file read where available, text bytes before parsing, and rows during tokenization. Reject exceeding a bound without truncated totals. Bound applies to upload and paste alike.
- Identifiers are nonblank, case-sensitive strings up to 128 characters; location up to 128 and plant zone up to 100. Do not trim away identity differences silently. Quantity is a positive safe integer; unit price and discount use dot decimals without exponents, thousands separators, signs or implicit rounding. Empty discount is invalid, not zero.
- One preview declares one plant zone; each row retains location and source. Show totals grouped by location, mapped publication and channel, with any overall total explicitly spanning displayed groups. This is not a selected-week completeness report.
- No current product success baseline is known. On the same synthetic mixed-quality file, record manual reconciliation minutes and corrections before use, then minutes and corrections with preview after use. Report observed avoided effort and uncertainty; invent no ROI or savings target. Real-source trials require a separate source contract and applicable P0 approval.

### High-Level Technical Design

Directional design sketches, not implementation code:

- **Boundary/components:** authenticated server page → own metadata action → actor-filtered publications → minimal DTO → client workspace. Local CSV → tokenizer → row schema → group analyzer → row results/aggregates. No arrow carries CSV to the action.
- **Protocol:** load authorized metadata → choose/paste file and plant zone → parse bounded text → map source SKU → analyze entire file → show statuses/totals. Metadata failure blocks analysis; mapping edits recompute rather than append.
- **Lifecycle:** metadata-loading → empty-ready → parsed-needs-mapping → preview. Metadata-denied/error and file-error are visible branches; replace/clear invalidates old results synchronously, and stale file-read completions cannot restore replaced input.
- **Classification:** structural error → no totals; identifiable conflicting tuple group → all conflict; identical group with validation/mapping errors → row errors with no contribution; identical valid group → one accepted and remaining duplicates. Identical-row representative uses source record order, while group contribution is order-independent.
- **CSV grammar surface:** unquoted field or double-quoted field with doubled interior quotes; comma separates fields outside quotes, LF/CRLF separates records outside quotes, EOF closes only a complete record. A quote in an unquoted field or characters after a closing quote before delimiter/record end are syntax errors.

### System-Wide Impact and Risks

Business-sensitive CSV stays in browser memory; request session credentials stay under existing authentication. Untrusted text is rendered as text, never executable markup, links or formulas. No new collection, migration, background task, durable audit or restore scope is introduced.
The three concrete threats are a direct action request bypassing the page (KTD2), recipe/customer over-disclosure (minimal DTO and strict headers), and adversarial CSV exhausting the tab or manipulating totals (bounds, exact grammar, KTD3/KTD4).
Repository owner is accountable for actual-data use and source validation; implementing engineer supplies sanitized synthetic evidence. Existing assurance release requirements remain applicable; no new legal compliance claim is made.

### Sources and Behavior Trace

`docs/index.md`, `docs/product-plan.md#selection-guidance`, canonical SAL/OPS links above, `docs/engineering-assurance.md#ass-access` and `#ass-release-evidence`, and `docs/design-system.md#ui-accessibility` govern the increment.
Single-pass source trace: `plan.actions.ts` authenticates then authorizes and reads publications with access enforced; its response includes parsed snapshots, so it cannot serve the R8 DTO. `src/collections/recipes.ts` owns publication ACLs, frozen version identity and administrator/editor/baker roles. `src/components/Header/index.tsx` owns workspace links. No observed server ingestion behavior is reused.
External implementation guidance: [Next data security](https://nextjs.org/docs/app/guides/data-security), retrieved through Context7; exact 16.4.6 documentation was unavailable, so current guidance supplements installed-source patterns rather than claiming version-specific proof.
No bake-off is needed: local versus server parsing and preview versus persistence were explicitly directed, and no consequential unresolved implementation alternative survives the bounded scope.

---

## Implementation Units

### U1. Bounded CSV contract and pure admission analysis

**Goal:** Produce deterministic per-row results and exact preview totals.

**Requirements:** R1–R7, AE1–AE3/AE5; KTD1/KTD3–KTD5. **Dependencies:** none.

**Files:** Create `src/features/operational-balances/csv.ts`, `schema.ts`, `analyze.ts`, `csv.test.ts`, `schema.test.ts`, `analyze.test.ts`; create `docs/formats/kopiec-sales-csv-v1.md` and `docs/examples/kopiec-sales-csv-v1.csv`.

**Approach:** Keep tokenization independent from validation and aggregate generation. Return structured Polish error codes/messages with record references. Publish the Assumptions as the proposed CSVv1 format contract, with a synthetic sample covering accepted, duplicate, conflict and invalid rows. Add no generic importer or persistence interface.

**Patterns:** `src/features/production-plans/deadline.ts`, `src/features/recipes/schema.ts` and their co-located test conventions.

**Test scenarios:**

1. Covers AE1: mapped 3 × 20.00 at 10% yields 5400 cents; repeating within file contributes once and replacing a preview has no accumulation.
2. Covers AE2: all permutations of two different P/7 contents, including a third identical copy and an invalid conflicting value, exclude the whole group.
3. Covers AE3: unmapped/unknown SKU, fabricated publication ID, missing unit, kg, negative/fractional quantity, malformed price, net basis and unsupported channel show distinct errors without invented values.
4. Validate Europe/Warsaw DST gap, both explicitly offset fall-overlap instants, offset mismatch, invalid date, invalid zone and absent offset.
5. Covers AE5: half-cent line rounding, 0%/100% discounts, decimal percentages, huge quantities/prices and totals cannot produce floating-point drift or silent overflow.
6. Quoted commas/newlines, doubled quotes, BOM, LF/CRLF and final newline parse correctly; unclosed quotes, stray quotes, duplicate/missing/extra headers and wrong column counts fail without partial totals.
7. Empty/header-only file, exact byte/row bounds, one beyond each bound and duplicate-heavy input behave predictably; missing identities never coalesce into a fabricated group.

**Verification:** Co-located unit tests establish parser, schema and analyzer outcomes independently of React and Payload.

### U2. Administrator metadata boundary and local workspace

**Goal:** Deliver the complete operator preview flow with server-enforced metadata access.

**Requirements:** R3/R6–R9, AE1–AE4; KTD1/KTD2. **Dependencies:** U1.

**Files:** Create `src/features/operational-balances/access.ts`, `metadata.actions.ts`, `metadata.actions.test.ts`, `components/SalesCsvPreview.tsx`, `components/SalesCsvPreview.module.css`, `components/SalesCsvPreview.test.tsx`, `src/app/(app)/operational-balances/page.tsx`; modify `src/components/Header/index.tsx`; create `src/components/Header/Header.test.tsx` for the added navigation behavior.

**Approach:**
1. Authorize before any metadata query, construct the R8 DTO and use typed failure results with generic sanitized Polish errors. Do not spread a Payload record into responses or logs.
2. Put disclaimer first, then file/paste input and zone, explicit mapping selectors, status summary, grouped totals and semantic per-row table. Retain no previous totals after input changes or failures.
3. Reuse `PageLayout`, `InputField` with unique ids, `Button`, CSS Modules, `src/styles.css` tokens and `src/media-queries.css`. Add a Polish workspace navigation link; link visibility is not authorization.

**Test scenarios:**

1. Covers AE4: action and page authorization deny anonymous/editor/baker before query; administrator response contains only allowed publication id/version/name, with no snapshot or user data.
2. Metadata rejection/failure and empty publication list have separate UI states, no zero-utarg fallback and no enabled analysis without prerequisites.
3. Covers AE1/AE3: select/paste sample, supply zone, choose mapping, see reclassification and totals; invalidating mapping removes contribution immediately.
4. Covers AE2: conflicting groups stay excluded after mapping changes and reordering; row errors remain inspectable by keyboard and accessible names.
5. Clear, replace, failed file-read and overlapping file selections cannot leave stale results or resurrect cleared content; remount starts empty.
6. CSV text such as markup/formula syntax displays literally; no action call receives file data or mappings, and no browser storage API is used.
7. Added navigation link resolves to the workspace and closes the existing mobile menu without disrupting keyboard focus behavior.

**Verification:** Focused action/component/navigation tests prove DTO shape, denial and session-state behavior; U3 supplies actual HTTP/browser proof.

### U3. Built-server evidence and accurate partial delivery documentation

**Goal:** Verify the shipped flow and document exactly which canonical behavior is demonstrated.

**Requirements:** R1–R9, AE1–AE5 and the canonical coverage table. **Dependencies:** U1/U2.

**Files:** Create `scripts/operational-balances-smoke.ts`, `src/tests/operational-balances.integration.test.ts`, `docs/verification/operational-balances-preview.md`; modify `package.json` with a focused production-smoke script, `docs/index.md` with the route/verification entry and `docs/projects/operational-balances.md` only within TASK-OPS-001's delivery/evidence account.

**Patterns:** `scripts/production-plans-smoke.ts`, `src/tests/production-plans.integration.test.ts` and `docs/verification/production-plans.md`; reuse explicit isolated synthetic database and credential handling.

**Test scenarios:**

1. Covers AE4: cookie-authenticated built-server requests for administrator, editor, baker, missing and invalid sessions test page plus directly discovered action transport; framework-wrapped denials must reveal neither publication names nor snapshots. Do not equate an HTTP 200 error envelope with authorization success.
2. Real publication fixtures prove actor-scoped metadata DTO and no protected recipe/draft data in serialized response. Existing publication REST permissions stay governed by their collection ACL, not a new global administrator restriction.
3. Actual browser login → navigation → file/paste → mapping → mixed-result preview → clear/reload exercises AE1–AE5 and confirms exact 54.00 PLN output, conflicts and unsupported-net errors.
4. Inspect browser network requests to demonstrate no CSV/mapping egress; compare isolated persisted application records before/after preview to show no sales writes, excluding ordinary authentication effects.
5. Exercise keyboard-only use, phone/tablet/desktop, high zoom, status text and visible focus against the existing style reference; record sanitized screenshots and actual failures separately from passes.

**Verification:** Built application and isolated HTTP/browser receipts identify source SHA, versions, commands, results and omitted checks. Update TASK-OPS-001 to `in-progress` with preview-only evidence and all remaining canonical flows; never mark full SAL AC or OPS completion.

---

## Verification Contract

All commands below are future implementation checks; none is a planning-time test result.
Use lockfile installation and explicit disposable `PAYLOAD_SECRET`/`DATABASE_URI` as required by `docs/index.md` and existing smoke isolation; never use an unknown database target.

| Check | Units | Required evidence |
|---|---|---|
| `npm run test` | U1/U2 | Exact arithmetic, permutations, quoted CSV, validation, action and component outcomes |
| `npm run test:integration` | U3 | Real Payload metadata access and unaffected persisted records |
| `npm run lint` | All | Lint result for final change |
| `npm run typecheck` | All | No type errors |
| `npm run build` | U2/U3 | Final production build succeeds |
| `npm run security` | All | Actual scan results and owner-qualified applicable deviations |
| New focused production smoke script | U3 | Built-server page/action denials and minimal allowed DTO |
| Actual browser inspection | U3 | Locality, numbers, mapping, error/reset behavior and design-system checks |

The U3 smoke script and its package entry are planned additions, not existing commands claimed to pass.
Record business before/after observations separately from functional synthetic evidence.
Real-source compatibility, broader P0 release approval and durable import guarantees are not established by this matrix.

---

## Definition of Done

- U1 parser/schema/analyzer tests demonstrate the contract, exact cents and order-independent conflict exclusion.
- U2 administrator-only metadata and local preview work through the existing shell, with required errors, reset behavior and accessible Polish UI.
- U3 supplies actual built-server HTTP/browser evidence and appropriate repository checks, with failures/skips stated honestly.
- Format documentation and synthetic sample match the implementation; all R/AE items link to tests or observed evidence in the verification receipt.
- TASK-OPS-001 remains `in-progress` after this increment, with partial coverage and deferred canonical behavior accurately recorded.
- No runtime import persistence, new package, customer fields, production-event/mass semantics or abandoned experimental code remains in the implementation diff.
