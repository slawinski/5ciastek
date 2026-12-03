---
title: Durable Sales CSV Admission - Plan
type: feat
date: 2026-11-30
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Durable Sales CSV Admission - Plan

## Goal Capsule

- **Objective:** Administrator zapisuje rozliczenie przyjęcia CSV, ponownie otwiera jego historię i rozpoznaje powtórzenia bez ponownego doliczenia sprzedaży.
- **Means:** Extend the operational preview through an explicit admission command and append-only receipts (KTD1–KTD5).
- **Authority:** `docs/product-plan.md` → `docs/projects/operational-balances.md#task-ops-001` → SAL-REQ-001/002/008 and SAL-AC-001/006, partially → `docs/engineering-assurance.md` and `docs/design-system.md`. This plan specifies a new saved-admission contract, not full SAL or STK delivery.
- **Execution profile:** Host implements directly in the existing checkout; this document grants no commit, push, branch or worktree authority. Planning performs no application execution.
- **Stop conditions:** An inability to prove atomic commit, actor enforcement, globally unique source identity or preserved historical values blocks delivery of this increment. Actual-data release has separate policy gates below.
- **Priority:** Complete the saved-admission path before selecting WRK rather than leave the new preview isolated. This follows the caller's delegated independent priority authority; it is a continuity choice, not a measured benefit claim or user approval of the technical design.

---

## Product Contract

### Summary

Administrator zachowuje lokalny podgląd, a następnie jawnie potwierdza wysłanie CSV i przyjęcie poprawnych unikalnych pozycji przez serwer. Potwierdzony zapis tworzy niezmienne rozliczenie dostępne w historii.

### Problem Frame

Podgląd znika po opuszczeniu strony i nie rozpoznaje sprzedaży przyjętej w poprzedniej sesji. Nie może więc być dowodem trwałego przyjęcia ani podstawą ponownego odczytu źródła.

### Requirements

**Confirmation and history**

- R1. CSV, mapowania i wyniki pozostają w pamięci przeglądarki do kliknięcia przez administratora „Potwierdź przyjęcie”; przed kliknięciem komunikat wyjaśnia, że dopiero ta operacja wysyła CSV do serwera i zapisuje rozliczenie. Nie wysyłać CSV podczas podglądu, zmiany mapowania ani automatycznego efektu.
- R2. Serwer ponawia pełną ograniczoną walidację CSV, strefy, mapowania i uprawnień do wskazanych publikacji; nie ufa statusom, nazwom ani kwotom klienta. Reguły składni i obliczeń zachowują `docs/formats/kopiec-sales-csv-v1.md` poza jawną zmianą granicy zapisu z R1.
- R3. Zapisane rozliczenie zachowuje tożsamości źródła/pozycji, mapowania, identyfikatory i wersje publikacji, historyczne nazwy, strefę, czas wystąpienia, ilości i kwoty oraz autora i czas zapisu. Ponowne otwarcie nie przelicza historii według bieżących nazw.

**Identity and truthful outcomes**

- R4. Tożsamość `(source,lineId)` obowiązuje w całej instalacji, również między administratorami i sesjami. Identyczna treść i kwalifikacja jest powtórzeniem; zmieniona treść, publikacja lub strefa jest konfliktem, bez nadpisania zapisanej pozycji.
- R5. Przyjąć tylko poprawne unikalne pozycje; powtórzenia, błędy i konflikty wykluczyć z nowych sum. Zachować status i przyczynę każdego rekordu oraz liczności, sumy i kwalifikację źródła w rozliczeniu; wynik częściowy nie oznacza pełnego sukcesu.
- R6. Poprawne strukturalnie żądanie z zerem przyjętych pozycji może utworzyć rozliczenie jawnie pokazujące zero i przyczyny. Błąd odczytu źródła/publikacji, odmowa, błąd całego pliku lub niepotwierdzony zapis nie tworzy pozornego rozliczenia sukcesu ani nie zastępuje ostatnich danych zerem.
- R7. Ponowienie tego samego potwierdzenia zachowuje klucz żądania i zwraca to samo zatwierdzone rozliczenie; ten sam klucz dla innego autora lub treści nie może ujawnić ani zmienić cudzego wyniku. Przy utracie odpowiedzi użytkownik widzi stan niepotwierdzony i może sprawdzić historię lub ponowić tę samą operację.

**Access and bounded scope**

- R8. Tylko administrator może potwierdzać oraz czytać rozliczenia i przyjęte pozycje przez UI, akcje, REST i Local API. Nieuprawniony odczyt nie ujawnia treści, a odmowa zapisu nie zmienia danych (SAL-REQ-008).
- R9. Zachować wszystkie istniejące ograniczenia brutto/sztuki/PLN i brak danych klientów. Przyjęcie nie tworzy ruchów STK, refundów, fizycznych zwrotów, uzgodnienia netto, korekt ani twierdzenia o kompletności tygodnia.

### Acceptance Examples

- AE1. **Covers R2–R5 / partial SAL-AC-001:** P/7, CH, sklep A, 3 szt. × 20 PLN, rabat 10% daje zapisane 54 PLN; ponowienie w nowym rozliczeniu dodaje 0 szt./0 PLN i status powtórzenia. P/7 z 4 szt. daje konflikt. Nieznany SKU pozostaje błędem bez tworzenia produktu.
- AE2. **Covers R1, R3, R7:** po samym podglądzie brak transmisji CSV i zapisu; po potwierdzeniu, ponownym otwarciu i zmianie nazwy receptury zachowane są pierwotna nazwa, wersja, strefa i 54 PLN. Ponowienie utraconej odpowiedzi zwraca ten sam identyfikator rozliczenia.
- AE3. **Covers R5, R6, R8 / partial SAL-AC-006:** plik z jedną poprawną, jedną błędną i jedną konfliktową pozycją pokazuje częściowe przyjęcie i wyłącznie sumę poprawnej. Editor, baker i osoba bez sesji nie mogą zapisać ani odczytać. Awaria źródła lub COMMIT pozostawia ostatni potwierdzony zakres i komunikat błędu.

### Scope Boundaries

Deferred to follow-up work: corrections with reasons and history, refunds/physical returns, stock movements and reconciliation, stockout and daily/hourly/week completeness, POS-specific source verification and WRK selection. SAL-REQ-001/002/008 and SAL-AC-001/006 remain partial; TASK-OPS-001 remains in-progress.

Considered and not built: generic import/event framework, background ingestion and automatic retries. One bounded CSV command and explicit stable-key retry suffice; revisit only for a separately specified adapter or operational workload.

---

## Planning Contract

### Baseline and Existing Evidence

Read baseline: clean preview checkout HEAD `ae867424e8b6c9c383f6b4aa321229d82d6ffb55`, including `d298e30` and `085a05f`. Caller reports PR #58 merged by squash and fetched `origin/main` at `944b1811c78a56e560e42eec02c1b00335fefbfe`; branch SHA equality is not expected and merge provenance is caller-supplied, not independently verified here. Reconcile relevant files against that fetched squash baseline before implementation without assuming the old feature branch contains unrelated main changes.

`package.json` installs Next 16.4.6, Payload/db-sqlite 3.94.2 and React 19.3.1. Use this task's implemented architecture despite stale current-stack wording in `AGENTS.md`.

Single-pass behavior trace: `SalesCsvPreview.tsx` reads locally with a generation guard; metadata is the existing server boundary. `production-plans/service.ts` creates an actor request, begins a transaction, passes `req` to Local API and awaits COMMIT before returning. `src/db/sqlite.ts` owns local-file `BEGIN IMMEDIATE` on a dedicated connection and closes it after COMMIT/ROLLBACK; do not replace it. `production-plans/access.ts` uses a Symbol and transaction presence for append authority. `src/collections/recipes.ts` protects user deletion for plan/scenario audit references but does not yet know sales history. `src/payload.config.ts` registers collections with this adapter; GraphQL is disabled.

### Key Technical Decisions

- KTD1. **Two domain collections:** add `sales-admission-rows` for accepted canonical identities and `sales-admission-batches` for immutable receipts. Both use `lockDocuments: false` so this addition does not expand unrelated shared-lock DDL. A batch-only JSON store cannot enforce canonical uniqueness independently; avoid a general event framework. Governs R3–R7.
- KTD2. **Server-owned serialized transaction:** authenticate first, bound and validate input, then create an authenticated local request and own one adapter transaction encompassing replay lookup, authorized publication reads, global identity recheck, accepted row creation and batch creation. Pass the same `req` and `overrideAccess: false` throughout; require a real active adapter session, not merely a caller-supplied transaction ID. Return success only after awaited COMMIT. Unique indexes are the final constraint, with bounded conflict/retry responses on contention. Governs R2, R4–R8.
- KTD3. **Immutable append authority:** use a service-only Symbol capability plus active-session membership and administrator checks in collection access and before-change hooks, including `overrideAccess: true` attempts. Deny update/delete in hooks as well as access. Do not export a JSON flag as authority. Follow the plan pattern while strengthening its transaction-presence check for these collections. Governs R3, R8.
- KTD4. **Distinct identity and payload fingerprints:** unique SHA-256 identity over an unambiguous versioned encoding of exact decoded `(source,lineId)`. Retain exact identity fields to verify matches. Fingerprint the complete decoded CSV tuple plus chosen publication ID/version and zone; retain the tuple and frozen projection, so a changed numeric spelling, payload, mapping or zone conflicts. Persist only accepted canonical rows; freeze every attempted record's status/reasons in its batch. Existing saved rows never change when a later batch conflicts. Governs R3–R5.
- KTD5. **Stable receipt replay:** unique global request key, stored actor and versioned command fingerprint over CSV text, zone and mapping command. Check actor and fingerprint before returning a replay. Fresh commands use fresh keys; an ambiguous failure retains the exact original command/key. Return committed frozen replay before revalidating mutable publication metadata, but reauthorize the administrator. No later source read may rewrite a committed receipt. Governs R6–R8.
- KTD6. **Additive generated schema:** use installed Payload tooling for migration TS/JSON snapshot and `payload-types.ts`, registering only the new migration in `src/migrations/index.ts`. Preserve historical migrations. Extend the user deletion audit hook to reject deletion of any referenced batch actor, including self/bulk/bypass paths, until the separate retention procedure is defined. Governs R3, R8.

The directive to reuse serialized SQLite was challenged against a batch-only/optimistic design: database-wide `BEGIN IMMEDIATE` already exists and global source uniqueness needs a durable constraint. The smaller existing-adapter design wins; no consequential unresolved mechanism warrants a bake-off. These are engineering decisions, not claimed user-approved settlements.

### Assumptions

- The installation is a single source-identity namespace; separate tenants/source aliases require a future explicit contract, never an implicit actor prefix.
- Proposed file names and receipt pagination details may follow local conventions. Use bounded paginated history reads rather than an unbounded all-history response.
- A new admission contract document will preserve CSVv1 parsing while explicitly owning the changed transmission/save boundary. Keep the historical preview plan unchanged and visibly link the old format notice to the new admission workflow.
- Syntactic whole-file failures produce no batch; valid files containing only duplicate/error/conflict rows can produce R6 receipts. Publication infrastructure failure aborts the command; a nonexistent or unauthorized mapped publication is a visible invalid mapping, without leaking protected metadata.
- Actual POS provenance, customer-data exclusion in practice, retention and release decisions remain unverified actual-use gates. No customer fields are added; free-text source fields must not be logged with raw CSV.

### High-Level Technical Design

**Topology and ownership sketch:** browser-local parser/analyzer → explicit admission action → admission service → existing SQLite adapter → rows + batch, atomically. History page/action and administrator REST reads consume frozen batch DTOs, not the current preview.

**Protocol sketch:** bounded command → authenticate → begin serialized transaction → replay lookup → authorized source reads → repeat parser/analyzer → persisted-identity classification → append rows + receipt → await COMMIT → receipt response. Replay branches directly from lookup to commit-confirmed saved response; failure branches roll back with no success.

**Lifecycle sketch:** local editing → local preview → explicit confirmation pending → committed receipt → reopened receipt. Failure before confirmed response → unconfirmed command → same-key retry/history lookup. Editing CSV, zone or mappings invalidates the old confirmation; it does not replace an in-flight immutable command.

**Classification sketch:** whole-file invalid → reject command; within-file differing tuples → all group members conflict; invalid/unmapped row → error; valid candidate absent in database → accepted; same stored tuple/qualification → duplicate; different stored tuple/qualification → conflict. New totals include accepted only. Batches freeze the classification at their commit, never retroactively changing earlier totals.

### System-Wide Impact and Risks

Assets are commercially sensitive sales data plus personal actor references. Administrators have installation-wide read/admit rights; editor/baker/anonymous have none. Trust boundaries are browser/action, action/service, Local API/hooks and SQLite commit. The application owner owns actual-data release and retention decisions under `docs/engineering-assurance.md#ass-risk`; legal applicability is unverified, not approved.

Source failure, forged calls, request replay, concurrent imports and ambiguous COMMIT threaten R3–R8; U2/U3/U5 provide the corresponding executable proof. Backup scope includes database, existing media and required secret/configuration recovery through existing operations, without publishing secrets. Restore readback must preserve rows, receipts, actor references and exact amounts. Migration rollback should restore an authorized backup, not delete source history or rewrite old migrations.

Current external guidance: Payload transaction and Local API access documentation (`https://payloadcms.com/docs/database/transactions`, `https://payloadcms.com/docs/local-api/access-control`) supports shared `req.transactionID` and explicit access enforcement. Context7 served 3.85.0 examples for the v3 query, not installed 3.94.2; verify installed CLI/schema behavior during implementation rather than assuming exact-version parity. Local adapter code is authoritative for serialization and COMMIT handling.

---

## Implementation Units

### U1. Specify the explicit admission boundary and frozen command

**Goal:** Make R1–R7 an explicit new contract without silently changing preview guarantees.
**Requirements:** R1–R7, AE1–AE3. **Dependencies:** none.
**Files:** new `docs/formats/kopiec-sales-csv-admission-v1.md`; update `docs/formats/kopiec-sales-csv-v1.md`; new `src/features/operational-balances/admission.schema.ts`, `admission.schema.test.ts`; reuse `csv.ts`, `schema.ts`, `analyze.ts`, `analyze.test.ts` in that feature.
**Approach:** Define bounded raw command, immutable receipt DTO and exact versioned encodings under KTD4/KTD5. Reuse the parser and exact cents calculation rather than introducing a second business validator.
**Test scenarios:**
1. Covers AE1: 3×20 with 10% yields 5400 cents; 3×0.05 with 10% rounds once to 14 cents.
2. Independently vary location, publication and channel to prove each grouping dimension separates totals; prevent safe-integer aggregate overflow.
3. Reject oversized input, excess records, malformed file and forged client totals; retain decoded spelling and exact case/whitespace identity.
**Verification:** Schema/analyzer tests establish identical client/server arithmetic and bounded input behavior.

### U2. Add immutable storage and additive migration

**Goal:** Establish the durable constraints and audit lifecycle for R3–R8.
**Requirements:** R3–R8. **Dependencies:** U1.
**Files:** new `src/collections/sales-admissions.ts`; feature `access.ts`; `src/collections/recipes.ts`; `src/payload.config.ts`; `payload-types.ts`; new generated `src/migrations/*_sales_admissions.ts` and matching `.json`; `src/migrations/index.ts`; new `src/tests/sales-admissions.integration.test.ts`.
**Approach:** Implement KTD1/KTD3/KTD6 with unique row identity and unique request key. Validate stored receipt/row consistency at the trusted append boundary. Keep actor relation and frozen publication values separate from mutable display lookups.
**Test scenarios:**
1. Create/update/delete through REST and Local API, including bypass, forged context and nonexistent transaction IDs, cannot manufacture or change history.
2. A populated pre-admission database migrates additively and retains recipes, publications, plans and scenarios; inspect generated DDL for unrelated lock/schema changes.
3. User deletion for referenced actors is denied for self, other, bulk and bypass calls; unrelated eligible deletion still follows existing policy.
**Verification:** Real database constraints and hooks enforce the invariant, with generated schema/types consistent and old migrations byte-preserved.

### U3. Implement transactional admission and receipt reads

**Goal:** Deliver the server-owned durable transition and retry behavior.
**Requirements:** R2–R8, AE1–AE3. **Dependencies:** U1, U2.
**Files:** new feature `admission.service.ts`, `admission.actions.ts`, `admission.actions.test.ts`; extend `src/tests/sales-admissions.integration.test.ts`; follow `src/features/production-plans/service.ts` and `plan.actions.ts`.
**Approach:** Implement KTD2/KTD4/KTD5, using fresh authorized publication metadata only for a fresh command. List and read committed receipts with bounded pagination; return frozen fields. Never treat saved conflicts as new sales or expose another actor's keyed replay.
**Execution note:** Establish real-DB duplicate/concurrency and COMMIT-failure proof before connecting the confirm button.
**Test scenarios:**
1. Covers AE1: import, restart/reopen, same-key retry, new-key identical batch, changed quantity, mapping and zone each produce the specified totals/statuses without mutating prior rows.
2. Two independent connections admit overlapping identities concurrently: one canonical row, truthful second result or retryable contention; repeat same request key and changed fingerprint/actor.
3. Inject publication read failure, row write failure, batch write failure and COMMIT failure: no partial rows/batches and no success DTO; retry after ambiguous response returns one committed receipt.
4. Covers AE3: mixed quality and all-duplicate/all-error files yield explicit partial/zero receipts; source failure and invalid whole file do not.
5. Administrator succeeds; editor/baker/anonymous fail for action/service/list/read/REST. Validate real access contexts, not only mocked predicates.
**Verification:** Integration and action results match saved database readback, including after connection restart.

### U4. Confirm, reopen and harden the local preview

**Goal:** Expose truthful local/pending/saved/history states.
**Requirements:** R1, R3, R5–R8, AE2–AE3. **Dependencies:** U3.
**Files:** feature `components/SalesCsvPreview.tsx`, `.module.css`, `.test.tsx`; new feature `components/SalesAdmissionReceipt.tsx`, `.test.tsx`; `src/app/(app)/operational-balances/page.tsx`; new `src/app/(app)/operational-balances/[batchId]/page.tsx`.
**Approach:** Apply R1 copy at file controls and confirm action. Keep immutable pending command/key separate from editing state, disable accidental double-submit and display server receipt rather than a saved-looking client preview. Link bounded history and reopen views using shared design tokens and Polish states.
**Test scenarios:**
1. Covers AE2: preview/map/edit/clear cause no CSV transmission; only explicit confirm sends it, then save/reopen renders frozen server values.
2. Same-file reselect: capture `File`, immediately reset native input, then read asynchronously so retry after failure fires again.
3. Clear-race regression resolves a NONEMPTY old file result and awaits React completion before asserting cleared state. File A resolving while B remains pending cannot install A or clear B's reading state.
4. Covers AE3: partial, zero, source failure, denied access and unconfirmed response have distinct readable outcomes; same-command retry retains key while changed command obtains a new key.
5. Keyboard/focus, mobile/tablet/desktop and zoom preserve confirmation notice, statuses, table access and history links without color-only meaning.
**Verification:** Component tests and actual browser confirm/reopen prove the explicit save boundary and races.

### U5. Prove deployed paths, recovery and narrow delivery evidence

**Goal:** Provide evidence for the bounded durable admission path.
**Requirements:** R1–R9, AE1–AE3. **Dependencies:** U2–U4.
**Files:** `scripts/operational-balances-smoke.ts`; `src/tests/fixtures/operational-balances-smoke.ts`; `src/tests/operational-balances.integration.test.ts`; `src/tests/sales-admissions.integration.test.ts`; new `docs/verification/operational-balances-admission.md`; `docs/index.md`; `docs/projects/operational-balances.md`; `docs/architecture/mvp-zero.md` for applicable operations notes.
**Approach:** Replace the workspace-wide no-write expectation only at explicit confirm; retain no-transmission/no-write assertions before confirm. Extend built HTTP role checks and isolated recovery evidence, then record only observed outcomes.
**Test scenarios:**
1. Built server with real authenticated cookies: administrator confirm and reopen, all other roles denied, raw REST writes denied, authorized REST reads correct.
2. Actual UI CSV→map→preview→confirm→history→reopen, plus network inspection proving no earlier CSV request.
3. Backup populated admission database, restore separately, restart another process and read exact historical identities, statuses, actor references and 5400 cents; retry still deduplicates.
4. Isolated migration/restore tooling refuses unknown or production targets before mutation; failures leave unrelated data unchanged.
**Verification:** Source-qualified logs and sanitized screenshots/readback support each claim. Update only the TASK-OPS-001 state receipt, keeping in-progress and naming remaining SAL/STK work. Do not modify the old preview plan or erase its historical evidence.

---

## Verification Contract

Planned checks only; none were executed during planning.

| Check | Scope | Required evidence |
|---|---|---|
| `npm run lint` and `npm run typecheck` | U1–U5 | New collections, generated types and action/UI contracts agree |
| `npm run test` | U1/U3/U4 | Arithmetic, command, race and confirmation scenarios |
| `npm run test:integration` | U2/U3/U5 | Real SQLite concurrency, append denials, migration, rollback and restore |
| `npm run build` then `npm run test:sales:production` | U4/U5 | Built route/actions/REST with actual roles and persisted readback |
| `npm run security` | Changed dependency and boundary applicability | Sanitized results and assessed findings, no invented waiver |
| Actual browser review | U4/U5 | Explicit confirm and reopen, network boundary, phone/tablet/desktop and keyboard |

Use `.node-version`, locked dependencies and explicitly isolated synthetic databases. Record source SHA, environment, commands, failures, skips and results in the new verification receipt. Generated migration/type tooling must come from installed Payload 3.94.2; exact generated SQL and snapshot are implementation-time outputs to inspect, not hand-written historical edits.

Before actual accounts/data, the application owner must satisfy P0: server access/validation, historical versions, isolated tests, verified backup/restore, CI evidence, threat assessment and personal-data/retention assessment. Actual POS source identity and gross/net semantics require verification. P1/P2 apply only at their policy-defined actual-use boundaries. A successful synthetic receipt is not approval or certification.

## Definition of Done

- U1–U5 deliver R1–R9 with linked AE evidence and no launch-blocking integrity/access finding.
- Accepted rows and batch receipt commit together, history survives restart/restore, and retries never increase sales twice.
- The explicit transmission boundary is visible and verified through the actual UI and built server.
- Generated migration is additive on populated data and existing application regressions pass.
- Abandoned implementation attempts are removed; no generic importer or unrelated cleanup remains.
- TASK-OPS-001 stays in-progress with a narrow durable-admission evidence receipt. No stock/refund/net/week completeness, actual-data approval or measured benefit is claimed.
