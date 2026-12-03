---
title: Manual B2B Order Intake - Plan
type: feat
date: 2026-12-03
deepened: 2026-12-03
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-task
execution: code
task: TASK-B2B-001
base_commit: 58c07df79744d9fb0c172f4eba1e24fc3e9af44d
---

# Manual B2B Order Intake - Plan

## Goal Capsule

- **Objective:** Operator przyjmuje ręczne zamówienie B2B, sprawdza jego warunki i ponownie odczytuje jednoznaczne zobowiązanie potwierdzone przez uprawnioną osobę.
- **Means:** Typed intake and contract forms, immutable verification and an explicit confirmation receipt on the existing durable SQLite service boundary (KTD1–KTD6).
- **Authority:** `docs/product-plan.md` → `docs/projects/b2b-orders.md#task-b2b-001` → `docs/specs/b2b-orders.md` and targeted REC/STK contracts → `docs/decisions.md` and assurance/design policies. This plan specifies the bounded implementation; canonical owners retain business authority and the task section alone owns delivery state.
- **Execution profile:** Synthetic implementation and local verification, followed by independent review. This document authorizes no implementation, commit, push or release by itself. A future executor needs separate execution authority; the caller owns shipping and merge decisions.
- **Stop conditions:** Stop a proposed extension at automatic cross-channel identity (DEC-004), post-fulfillment lifecycle (DEC-005), actual-customer/commercial-data use without the R9 release evidence, or inability to demonstrate actual database atomicity. These do not block isolated synthetic implementation.

---

## Product Contract

### Summary

Administrator przyjmuje formularz lub ręcznie przepisuje wklejoną treść źródłową do szkicu, zapisuje weryfikację umowy i zdolności, a następnie jawnie potwierdza wskazaną wersję.
Historia pokazuje oddzielnie szkic, wynik weryfikacji i potwierdzenie, także po ponowieniu lub odtworzeniu bazy.

### Problem Frame

Ręczne zamówienia gastronomii i hurtu wymagają sprawdzenia klienta, pozycji i warunków umowy przed powstaniem zobowiązania.
Samo przepisanie wiadomości nie dowodzi poprawności ceny, ilości ani możliwości dostawy.
Brak zintegrowanych danych o ludziach, produkcji lub surowcach nie powinien uniemożliwiać obsługi ręcznej, ale nie może wyglądać jak potwierdzona zdolność.

### Requirements

**Przyjęcie i warunki**

- R1. System musi umożliwić zapis szkicu z rzeczywistych pól formularza oraz z ręcznie przepisanej, wklejonej treści e-maila lub innego źródła, zachowując wskazane pochodzenie. Zapis szkicu nie potwierdza zamówienia. Owner: B2B-REQ-001/003; B2B-AC-001.
- R2. Przed potwierdzeniem system musi sprawdzić kontrahenta i kontakt, termin ze strefą, SKU, jednostki, ilości, cenę z podstawą netto/brutto, MOQ i okres obowiązywania względem jawnych warunków właściwej umowy. Błędy pozostają przypisane do pól i pozycji; brak warunków nie daje wartości domyślnych. Owner: B2B-REQ-002; B2B-AC-002; REC-REQ-001; STK-REQ-001.
- R3. System musi zachować niezmienne dane każdej zapisanej wersji szkicu oraz wynik, zakres, autora i czas jej weryfikacji. Zmiana istotnych danych szkicu wymaga weryfikacji nowej wersji. Owner: B2B-REQ-003 i Lifecycle-and-invariants.

**Zdolność i zobowiązanie**

- R4. System musi pokazać odrębne wyniki ręcznego sprawdzenia WRK, OPT i STK ze źródłem, datą, wersją i zakresem. Brak, błąd, nieaktualność lub niezweryfikowane źródło pozostawia „wykonalność niezweryfikowana” i wymaga zapisanej decyzji uprawnionej osoby. Owner: B2B-REQ-004; ręczna część B2B-AC-003.
- R5. System musi ostrzec o udokumentowanym ograniczeniu nowych ilości i zachować dotychczasowe potwierdzone zobowiązania. Nie może redukować ich automatycznie ani przedstawiać ręcznej decyzji jako wyniku solvera. Owner: B2B-REQ-005; B2B-AC-004.
- R6. Potwierdzenie musi być osobnym, jawnym działaniem uprawnionej osoby odnoszącym się do zapisanej wersji i jej weryfikacji. Odmowa, timeout lub niepotwierdzony zapis nie dają sukcesu. Owner: B2B-REQ-003/010; B2B-AC-001/008.

**Dostęp, trwałość i dopuszczenie**

- R7. Wszystkie powierzchnie tego przyrostu muszą być dostępne wyłącznie administratorowi, z osobną kontrolą odczytu, zapisu, weryfikacji i potwierdzenia na serwerze. Pozostali użytkownicy nie odczytują kontaktów, warunków ani historii i nie wywołują przejść. Owner: B2B-REQ-010; B2B-AC-008; `docs/engineering-assurance.md#ass-access`.
- R8. Ponowienie znanego żądania musi odczytać pierwotny zapis bez kolejnego zobowiązania, a współbieżność i awaria nie mogą pozostawić częściowego przejścia. Historia musi zachować wartości po migracji i odtworzeniu. Owner: B2B Lifecycle-and-invariants; B2B-AC-008; assurance `ass-integrity`/`ass-recovery`.
- R9. Użycie rzeczywistych danych kontrahentów i umów wymaga oceny minimum pól, podstawy przetwarzania, uprawnień, retencji, kopii, żądań osób i zatwierdzenia odpowiedzialnych za wdrożenie. Syntetyczny przykład nie spełnia tej bramki. Owner: B2B-REQ-010; TASK-ASS-005; assurance `ass-privacy`/`ass-legal`/`ass-release-evidence`.

### Scope Boundaries

This increment ends at confirmation and readback. The task's coverage of B2B-REQ-001–005/010 is the manual path, not completion of the whole capability specification.

- No AI extraction, email-provider connection, solver, shipments, production execution, invoice/export generation, client reports, or automatic forwarding to PLN.
- No autonomous reductions, stock movements, workforce publication or production-plan approvals.
- No automatic duplicate identity by content, fuzzy matching or cross-channel reconciliation. DEC-004 remains OPEN.
- No partial fulfillment, post-production/issue amendments, cancellations or remainder closure. DEC-005 remains OPEN.
- Considered and not built: a global CRM, contract catalog, SKU-master migration, capacity reservation ledger, background retry queue, and general-purpose workflow engine. Sourced order-local inputs and the existing explicit command boundary suffice here; a shared provider or automated multi-order allocation would justify revisiting those mechanisms.

#### Deferred to Follow-Up Work

TASK-B2B-002 owns change/cancellation workflows after confirmation, actual PLN handoff, fulfillment and agreed duplicate identity. TASK-B2B-003 owns full automatic capacity adapters and customer/channel metrics. The manual parts of B2B-AC-003 are covered here; its PLN clause is explicitly left to TASK-B2B-002. B2B-AC-005–007 and issuance/export clauses of B2B-AC-008 are not completion claims for this increment.

### Acceptance Examples

- AE1. **Covers R1, R3, R6 / B2B-AC-001:** Formularz K, 30 szt. A, termin 06:00, tworzy wyłącznie szkic. Wklejony e-mail z tym samym żądaniem pozwala ręcznie uzupełnić pola i zobaczyć źródło. Dopiero oddzielna weryfikacja i potwierdzenie zapisują autora i czas zobowiązania.
- AE2. **Covers R2 / B2B-AC-002:** Warunki K określają A, 8 PLN netto/szt., MOQ 20 i jawny okres. Szkic z B, 10 szt. i 7 PLN pokazuje niezależne błędy SKU, MOQ i ceny. Poprawne 30 szt. A za 8 PLN w okresie pozwala zakończyć walidację; ilość ujemna lub nierozpoznawalny termin nie są poprawiane automatycznie.
- AE3. **Covers R4, R6 / B2B-AC-003, część ręczna:** Przy braku OPT/STK/WRK administrator zapisuje weryfikację i decyzję z podstawą. Potwierdzone 30 szt. nadal ma „wykonalność niezweryfikowana”, bez zapisu PLN.
- AE4. **Covers R4, R5 / B2B-AC-004:** Istnieje potwierdzone 50 szt. Nowe 30 ma źródłowo udokumentowaną pozostałą zdolność 20. System ostrzega i pokazuje najwyżej 20 nowych sztuk w tym zakresie, bez zmiany 50. Edycja nowego szkicu na 20 wymaga nowej weryfikacji; zmiana terminu unieważnia aktualność poprzedniego sprawdzenia.
- AE5. **Covers R6–R8 / B2B-AC-008:** Editor/baker/anonimowy nie odczytuje ani nie potwierdza K/123. Po utracie odpowiedzi administrator ponawia ten sam klucz i odczytuje pierwotne potwierdzenie; inna treść pod tym kluczem daje konflikt, nie drugie zobowiązanie.

---

## Planning Contract

### Assumptions

These are explicit, unvalidated planning bets, not session-settled B2B choices or new commercial policy. The technical mechanisms below implement the request under these bounded inputs.

- A1. One administrator role may perform intake, verification and confirmation; each permission is checked separately, without a new role system or a four-eyes rule. Confirmation remains a separate deliberate action even when the actor is the verifier.
- A2. A manually transcribed, sourced agreement is sufficient for the synthetic flow. It has a document reference/version and source-confirmed interpretation of price, unit, MOQ and validity; no contract provider or global customer registry is required.
- A3. Each order has one customer, one pickup/delivery deadline and multiple line items. The agreement input declares whether MOQ is per SKU/unit across that order and whether validity is tested against that deadline. Only explicitly declared supported rules are verifiable; other contract interpretations remain an identified unsupported condition, not an inferred rule.
- A4. Draft revision editing is in scope before confirmation. Confirmed orders are read-only in this increment; amendments retain their future home under TASK-B2B-002. Known request replay is not automatic duplicate recognition.
- A5. Manual capacity statements describe residual ability for the named order/SKU/period, already accounting for other commitments according to the cited source. The application does not derive resource capacity or reserve shared stock from those statements.

### Existing Evidence and Conflicts

At base `58c07df79744d9fb0c172f4eba1e24fc3e9af44d`, `package.json` installs Next 16.4.6, React 19.3.1, Payload and SQLite adapter 3.94.2, libSQL 0.14.0, Drizzle 0.45.2 and Zod 4. The branch is `feat/manual-b2b-orders`, based on the merged workforce increment. No production B2B module or contract/SKU master is registered in `src/payload.config.ts`.

`AGENTS.md` still describes the old TanStack runtime and future migration. This conflicts with installed dependencies, `docs/index.md#current-stack-and-applicability`, and executable architecture. Use the installed stack as requested; do not migrate or repair unrelated guidance in this increment. `docs/specification-style.md` also has a stale DEC-001-open sentence; `docs/decisions.md#dec-001` is the current accepted owner.

The scoped behavior trace follows `workforce.actions.ts` → `workforce/service.ts` → `workforce/access.ts` → `src/db/sqlite.ts` → collection hooks. Actions authenticate current cookies; a service-created request carries a private Symbol and an active session. The adapter opens a dedicated local connection with `BEGIN IMMEDIATE`, propagates that session through Payload operations and closes on commit/rollback. WRK checks replay before stale-head rejection and keeps command result separate from the current projection. Its integration tests inject append and actual commit failures, race writes and restore in a separate process. These are inspected patterns and existing test definitions, not newly executed evidence.

PLN supplies frozen publication/deadline patterns in `src/features/production-plans/{service,snapshot,deadline}.ts`. WRK is the better history-list model because it pages metadata and loads selected snapshots. OPS supplies exact money and explicit SKU-to-publication mapping patterns in `src/features/operational-balances/{schema,analyze,admission.service}.ts`; its piece-only sales contract must not silently become the B2B unit contract. Recipe `code` is optional and not unique, and `portionGrams` is dough mass, not saleable product weight.

### Key Technical Decisions

- KTD1. **Use one feature service and three append-only collections.** Add `b2b-order-revisions`, `b2b-order-verifications`, and `b2b-order-confirmations` under `src/features/b2b-orders` and `src/collections/b2b-orders.ts` (R3, R6, R8). All store schema-versioned bodies, actor, recording time, request key and fingerprint. Revisions own order identity and input, verifications bind a revision and frozen validation/source evidence, confirmations bind both. Separate verification facts preserve failed/manual checks without turning a save into approval. A mutable order plus loose audit log would make historical readback and replay harder; a global event bus is unnecessary. No bake-off is needed: the established append-only service boundary already resolves the mechanism, and neither alternative needs further development to reject it.
- KTD2. **Use the existing real SQLite transaction adapter without changing it.** Every command and coherent detail read uses one service-owned request and one real adapter transaction, with every nested read/write receiving that request (R7, R8). Refuse a null transaction or missing active session. Begin contention gives a visible retryable conflict; failed commit gives unconfirmed persistence, never success. Reuse WRK's private Symbol capability and actual-session hook guards, not a client-provided context flag. Default Payload SQLite behavior and a process mutex alone do not satisfy the contract. Current [Payload transaction guidance](https://payloadcms.com/docs/database/transactions) warns that stock SQLite transactions should remain disabled due to locking; the inspected custom adapter is a repository-specific departure that requires the real-database proofs in U2/U5. Context7 supplied current Payload docs, not an indexed 3.94.2 snapshot.
- KTD3. **Separate request replay from manually known order identity.** Generate an opaque order key and one request key per intent; retain the exact pending command while its outcome is ambiguous (R8). Fingerprints bind a versioned canonical encoding of normalized command content, kind, expected bases and actor, excluding only the request key. Use unique actor/request-key indexes per command collection. Replay lookup occurs after current authorization and syntactic validation but before head/source checks, returning the original stored result without revalidating it against changed current sources. Known intake identity is an operator-entered tuple of source namespace, customer reference and source order reference, encoded without delimiter ambiguity; its unique nullable field appears only on revision 1. Later revisions preserve that identity. A new-key creation colliding with a known identity returns a conflict with the existing order link, never another order. The operator assigns an internal intake reference where an external ID is absent and explicitly decides whether it denotes a new independent order or an existing record. No content hash, email Message-ID interpretation or channel matching establishes business identity (DEC-004).
- KTD4. **Pin user-entered contract data and explicitly mapped publications.** Do not invent a CRM, price list or SKU source (R1, R2). Use the input contract below; publication IDs are selected explicitly for each contract SKU, and the server freezes accessible publication ID/version key/name with verification. An optional recipe code is only a displayed hint. Unknown or ambiguous SKU mapping is a field error; source lookup failure is a distinct source error. Historical reads use frozen evidence rather than re-reading current recipe, contact or contract values.
- KTD5. **Use typed, bounded raw drafts and strict semantic verification.** Structural schemas bound all submitted data while allowing incomplete/invalid business fields to remain editable drafts (R1–R3). Verification parses raw field strings with strict schemas, records all independent field issues and freezes successful normalized values. Confirmation rejects failed or unsupported commercial validation. No binary floating-point money/unit comparison, implicit rounding, VAT conversion or automatic contract interpretation is introduced. Numeric and time details belong to the input contract below.
- KTD6. **Capacity is source-qualified evidence, not an optimizer or reservation.** Use three manual check records, one per WRK/OPT/STK, and freeze them against the exact revision (R4, R5). Check states are `supported`, `limited`, `missing`, `unverified`, `failed`, or derived `stale`. Supported/limited states require a source reference/version, checked-at instant, validity end and explicit coverage of order deadline/lines. Quantified residuals use the contract's item units and an explicit already-accounted-commitments note. Unknown is never numeric zero. A valid scoped limit can show a maximum for the affected line; the minimum of supplied compatible limits is only a bound within that stated scope, not whole-order feasibility. Multi-item/shared-resource allocation remains unverified unless the human source expressly covers the full proposed mix. All-sourced results say „Zweryfikowano ręcznie”, never automatically verified. Confirmation records a human decision, its reason and acknowledgments, retaining every missing/limited/stale qualification. Expiry between verification and confirmation is evaluated at confirmation time and preserved in that receipt; an expired check becomes unverified, not silently renewed. The submitted acknowledgments must cover each currently evaluated unverified or limited scope. If expiry introduces an unacknowledged scope, append no confirmation and return a known validation conflict with its refreshed qualification preview; require a new deliberate decision on that preview.
- KTD7. **Protect every access surface with existing roles.** Administrator-only reads and separate service checks for save/verify/confirm implement A1 and R7. Deny direct creates/updates/deletes through REST and Payload Admin even for administrators; use immutable hooks to deny forged/bypassing Local API writes. GraphQL remains disabled. Server actions authenticate the current session on every call, reject unknown properties and return minimal typed DTOs with sanitized Polish failures. [Next Server Actions guidance](https://nextjs.org/docs/app/guides/updating-data#security) treats actions as public POST endpoints: page gating is insufficient. Context7 served Next 16.4.5 guidance for installed 16.4.6. Retain the existing 8 MiB transport cap in `next.config.mjs`, add the feature's smaller schema bounds, and do not widen origins.
- KTD8. **Read history directly and freeze at confirmation.** List recent revision metadata and receipt metadata in pages of 20; detail reads return head, latest verification for that head, confirmation, selected revision and selected verification (R3, R6, R8). Query IDs must belong to the requested order. Pinned URLs are read-only and preserve selection through pagination. New draft versions invalidate earlier verification for the current head without deleting it. One unique confirmation per order is terminal here; a fresh key targeting an already-confirmed exact revision/verification returns that receipt, while a different target is a conflict. Read operations append no business rows.

### Input Contract

The following is engineering resolution of the task's required forms. Actual field necessity and retention remain subject to R9. It establishes no universal tax, price, MOQ or cancellation policy.

| Area | Typed fields / verification semantics |
|---|---|
| Source | `kind` = form/email/manual-source; source namespace, customer reference, source order reference, source document reference/version and occurred-at time if supplied. Pasted content is a deliberately selected plain-text excerpt, not a full mailbox or attachment archive. Show a minimization reminder before persistence; render it escaped, never as HTML or a fetched URL. |
| Customer/contact | Customer reference and business display name; contact name/role label and at least one explicitly supplied email or phone. Trim bounded strings, validate supplied email/phone syntax without assuming a country, and reject blank contact channels. No tax ID, personal address or invoicing profile is needed here. Pickup/delivery mode and a necessary delivery-instruction text are explicit, not inferred from a missing address. |
| Deadline | One local datetime including seconds, explicit IANA zone and offset. Reuse PLN's DST-consistent parsing without changing PLN. Reject impossible dates, DST gaps and offset/zone mismatch; a fold requires the supplied valid offset. Store the original local/zone/offset plus UTC instant. Past dates are not silently moved or made a universal cutoff; source conditions determine admissibility. |
| Requested items | Stable line ID, explicitly selected contract-row ID, requested SKU, quantity string, commercial unit (`piece`, `g`, `kg`), requested unit-price PLN string and `net`/`gross` basis. Keep requested values distinct from governing contract rows. Compare the selected row's SKU, MOQ and price independently: B/10/7 against the selected A/20/8 row yields all three issues without silently mapping B to A. Missing/dangling row selection is a separate issue. |
| Agreement | Agreement reference/version, customer reference, source attestation, validity-start/end instants, explicitly selected inclusive boundary convention and `deadline` applicability. Empty interpretation choices fail verification. Synthetic agreement K-v1 expressly chooses closed bounds at the delivery instant; this is fixture data, not a default policy. Other rules remain unsupported with named issues. |
| Agreement rows | Stable row ID, exact SKU, selected publication ID, contract unit, unit price, net/gross basis, MOQ quantity and unit, and explicit `per-sku-order` aggregation rule. No fallback from missing price/MOQ. Reject overlapping/duplicate applicable rows for the same SKU. Aggregate requested quantities bound to the same contract row for MOQ under that declared rule, while any SKU mismatch remains blocking; validate each line's price, unit and SKU separately. |
| Quantity/unit precision | Positive integer pieces; mass input in g up to 3 decimals or kg up to 6 decimals, representing exact 0.001 g increments under DEC-001. Reject exponent notation, grouping separators, nonfinite/negative/zero values and excess precision. Convert g↔kg exactly; piece↔mass requires an explicit positive source-qualified `gramsPerPiece` for that SKU, not recipe dough portion mass. Require exact whole-piece results when the target is pieces; unsupported or inexact conversion is a field issue. |
| Price/MOQ | Nonnegative PLN decimal price with at most 2 decimal places, normalized to integer grosz strings; an explicit sourced zero may be valid, missing is not zero. Currency must explicitly be PLN. Price basis and unit must match the applicable row after exact declared conversion. Compare quantities, prices and MOQ with integer/rational arithmetic. Do not compute a payable invoice total or introduce a rounding rule for fractional-grosz extensions; show normalized unit prices, quantity and validation evidence. |
| Manual capacity | Three typed source check forms under KTD6, with textual basis and optional per-line residuals. Missing is an explicit choice with no made-up source/date/version. Source error text is sanitized. Empty successfully read publication metadata differs from failed retrieval; manual check „brak danych” differs from explicit zero available capacity. |
| Human decision | Exact revision and verification IDs, expected current bases, explicit confirmation intent, reason and acknowledgments of unverified/limited scopes. Actor and recording time are always server-owned. A client cannot submit a verified result, actor or confirmation timestamp. |

Bounds: at most 100 requested lines and 100 contract rows, 128-character identifiers, 200-character names, 254-character email, 64-character phone, 2,000-character notes, 16 KiB UTF-8 selected source excerpt and 256 KiB UTF-8 normalized command. Numeric tokens are at most 24 digits excluding decimal point/sign; use BigInt-backed exact arithmetic and string DTOs. These are technical bounds, not commercial maxima. Enforce them client-side for feedback and server-side before expensive normalization; include the whole command, not just its excerpt, in the byte bound.

### High-Level Technical Design

**Component sketch — ownership and directed calls (KTD1/KTD2/KTD7).**

| Component | Receives | Calls / owns |
|---|---|---|
| `/b2b-orders` and detail route | Authenticated navigation and query selection | Feature actions; PageLayout shell |
| Typed feature workspace | Raw draft fields and explicit intents | Save, verify, confirm actions; no direct collection writes |
| Server actions | Untrusted commands + actual cookies | Session authorization and feature service |
| Feature service | Authorized command | One custom SQLite transaction; source reads; frozen evidence |
| Immutable collections | Private request capability + live transaction | Stored revisions, verifications, confirmations and unique indexes |
| Read DTO projection | Pinned IDs + paginated metadata | Frozen values only; no approval or domain writes |

**Lifecycle sketch — state changes (R3/R6; KTD8).**

| Current projection | Intent | Result |
|---|---|---|
| Unsaved | Save | Immutable draft revision 1 |
| Draft | Verify | Immutable failed/passed commercial verification for this revision |
| Draft or verified, unconfirmed | Edit/save | New draft revision; older verification remains historical |
| Latest commercially valid verification | Confirm | One immutable confirmation, with manual-capacity qualifications |
| Confirmed | Read/replay | Original confirmation; no new commitment |
| Confirmed | Edit/replace/cancel/issue | Unsupported boundary; no mutation |

**Command protocol sketch — transaction order (KTD2/KTD3).**

1. Authenticate and authorize the requested operation; structurally validate and normalize the command.
2. Begin a real transaction and create the private active-session request.
3. Check actor/key replay and fingerprint; return the original result on exact replay.
4. Read current revision/verification/confirmation in that transaction and enforce expected bases and order ownership.
5. Evaluate the command from authoritative saved input, append its complete evidence and enforce database uniqueness.
6. Commit before returning success. A later projection failure does not undo a committed receipt: show an unconfirmed response with the retained key, then reconcile by replay/readback.

**Data-flow sketch — no current-source substitution (KTD4/KTD5).**

| Stage | Output consumed by the next stage |
|---|---|
| Pasted excerpt / typed fields | Bounded raw draft, explicit source identity |
| Saved draft | Immutable revision, not an accepted order |
| Verification source read | Server-resolved publication metadata + normalized agreement and field results |
| Manual check capture | Source-qualified capacity evidence tied to revision digest |
| Confirmation | Revision + verification IDs/digests, decision, confirmation-time qualifications |
| Historical read / restored read | Original frozen inputs/results, not recomputed commercial terms |

**Decision sketch — confirmation eligibility (R2/R4/R6).**

| Observed condition | Result |
|---|---|
| Wrong role / invalid session | Deny before protected read or append |
| Stale expected head, latest verification or confirmation | Conflict; preserve local input and require explicit reload |
| Invalid/unsupported commercial data or failed publication lookup | No confirmation; field/source issues remain visible |
| Commercially valid; any manual check missing/failed/stale | Unverified capacity; explicit informed human decision permitted |
| Commercially valid; documented limit below request | Warning + qualified human decision; no automatic reduction |
| Commercially valid; all scoped checks supported | Manually verified capacity only; explicit confirmation still required |

**Command/API sketch — trusted inputs and outputs (KTD7).**

| Operation | Input | Durable effect / response |
|---|---|---|
| Load metadata | Page/search selection | Publication options or distinct empty/failure state; no write |
| Save draft | Order key, request key, expected head and verification/confirmation bases, bounded input | Revision DTO |
| Verify | Order key, revision ID, expected latest verification/confirmation, request key, three manual checks and verifier note | Verification DTO with server-derived field/source results |
| Confirm | Order key, revision/verification IDs, expected bases, request key, decision and acknowledgments | Confirmation DTO; never accepts unsaved edits |
| Read/list | Order key, selected IDs, page | Coherent current/pinned projection or explicit denied/not-found/source failure |

**Persistence-lineage sketch — constraints (KTD1/KTD3/KTD8).**

| Record | Database uniqueness and retained links |
|---|---|
| Revision | `(orderKey, version)`, `(actor, requestKey)`, nullable unique known intake identity on v1; previous revision and immutable source tuple |
| Verification | `(orderKey, sequence)`, `(actor, requestKey)`; revision relation/digest, previous verification, raw check inputs and frozen outcome |
| Confirmation | Unique `orderKey`, `(actor, requestKey)`; exact revision and verification relations/digests plus frozen confirmation-time qualification |
| Actor | Existing user relationship; reject deleting any audit-linked actor through user hooks pending an approved retention procedure |
| Migration | Three new non-locking collection tables and their required indexes/relations; existing business tables and legacy lock relationships preserved |

All relation IDs must be checked for matching order and revision before use. Immutability hooks validate schema version, matching actor and private active-session authority even when Local API access is bypassed. Verification must recompute from the saved draft; confirmation must read and validate the saved verification rather than accept a client result. Database indexes, not React disabling, enforce cardinality.

### System-Wide Impact and Risk Ownership

| Risk / boundary | Smallest required control and evidence | Accountable owner |
|---|---|---|
| Contacts, excerpts and commercial terms leak through APIs | R7/KTD7 role matrix; deny page/action/REST/list/detail/populated/admin/local surfaces; sanitized failures/logs; no raw source in list summaries | Implementation maintainer; deployment security owner before actual use |
| Duplicate confirmation or stale verification | KTD3/KTD8 unique constraints + expected bases + race/replay tests | B2B maintainer |
| Stock adapter semantics mistaken for atomicity | KTD2 real BEGIN/COMMIT and hook-fault tests with exact SQL before/after comparison | Persistence maintainer |
| Invalid contract interpreted as a default | A3 + input contract; unsupported rules block commercial verification, never invent a value | B2B domain approver supplies actual agreement |
| Manual capacity overclaimed | KTD6 qualified status and sourced bounds; no automatic allocation/reservation; decision remains visible | Human confirmer and source owner |
| Migration damages populated existing features | Additive migration and verified populated pre/post restore in U5 | Deployment/recovery owner |
| Immutable history mistaken for perpetual PII retention | R9 actual-use gate; minimal excerpt and fields; no casual deletes or indefinite-retention claim | Controller/deployment owner with privacy/legal reviewer |

No additional runtime dependency, framework migration or shared-domain service refactor is needed. The shell gets one B2B navigation entry with no protected data. The user-deletion guard gains B2B audit references; unrelated auth behavior remains governed by its existing tests. No agent/MCP action surface is added because AI and automation are explicitly excluded.

### Sequencing and Deferred Implementation Details

U1 resolves schemas and validation; U2 adds durable services/migration; U3 exposes authenticated actions and history; U4 completes typed operator screens; U5 proves built HTTP behavior and populated recovery; U6 records evidence and release boundaries. U3 and U4 depend on the same U1/U2 contract, not on future provider integrations.

Generated migration timestamps, exact generated index names and final component helper names are execution-time details. Preserve the constraints above and reject generated unrelated legacy lock-FK drift rather than rewriting old migrations. Any migration or concurrency result that contradicts KTD2 blocks declaring the implementation complete; planning makes no runtime success claim.

---

## Implementation Units

### U1. Define sourced commercial validation and frozen evidence

**Goal:** Validate the typed manual order against its explicit agreement without inventing prices, SKU matches, units or capacity.

**Requirements:** R1–R5; AE1–AE4; KTD4–KTD6; A2/A3/A5.

**Dependencies:** None beyond the installed stack and immutable recipe publications.

**Files:** Create `src/features/b2b-orders/schema.ts`, `commercial.ts`, `capacity.ts`, `snapshot.ts`, `validation.ts` and corresponding `schema.test.ts`, `commercial.test.ts`, `capacity.test.ts`, `snapshot.test.ts`; create `src/tests/fixtures/b2b-orders.ts`. Reference `src/features/production-plans/deadline.ts` and OPS exact-money patterns without broadening their contracts.

**Approach:**
1. Separate bounded raw draft schemas from semantic verification and persisted snapshot schemas under KTD5.
2. Implement the input contract's exact comparison, explicit interpretation selections and per-field issue accumulation.
3. Derive and freeze commercial and manual-capacity results with versioned canonical encodings, preserving raw evidence needed to explain an issue.

**Test scenarios:**
1. Covers AE2. K-v1/A at 8 PLN net/piece and MOQ 20: B/10/7 reports SKU, MOQ and price issues independently; A/30/8 with complete K data passes.
2. Missing price/MOQ/basis/unit/validity/interpretation blocks commercial verification; explicitly sourced zero price is not confused with missing.
3. Pieces reject fractions; grams/kilograms round-trip exactly at 0.001 g; excess precision, exponent input and overflow bounds fail without coercion.
4. 1 kg is not 1 piece. An explicit saleable grams-per-piece source permits an exact conversion; recipe portion mass alone and fractional target pieces do not.
5. Repeated SKU lines aggregate for an explicitly per-SKU MOQ; one wrong line price still fails. Duplicate applicable agreement rows are ambiguous, not first-match-wins.
6. Closed validity endpoints pass exactly, outside fails; a missing boundary convention or unsupported MOQ/date interpretation remains unsupported. DST gap/fold, impossible date and wrong offset follow the deadline contract.
7. Covers AE3/AE4. Missing, known zero, failed and expired capacity remain distinct; 30 requested/20 residual yields only a scoped bound, not an allocation or mutation of confirmed 50.
8. Snapshot encoding survives JSON round-trip and preserves big exact values as strings; changing raw draft, agreement or deadline changes its bound digest.

**Verification:** Named canonical examples and invalid/boundary inputs have deterministic, localized issues and reproducible frozen results. No test establishes a real contract or capacity value.

### U2. Persist atomic drafts, verification and confirmation

**Goal:** Make each order transition durable, immutable, authorized and safely replayable.

**Requirements:** R3, R6–R8; AE5; KTD1–KTD3/KTD7/KTD8.

**Dependencies:** U1.

**Files:** Create `src/features/b2b-orders/access.ts`, `service.ts`, `src/collections/b2b-orders.ts`, timestamped `src/migrations/*_b2b_orders.ts` and its `.json` snapshot, and `src/tests/b2b-orders.integration.test.ts`; modify `src/payload.config.ts`, `src/migrations/index.ts`, `src/collections/recipes.ts`, `payload-types.ts`, and `src/tests/recipes.integration.test.ts` for latest-schema unwind order.

**Patterns:** WRK private-capability/session hooks and transaction helper, PLN publication snapshots, OPS immutable admission evidence. Preserve `src/db/sqlite.ts` as the existing adapter.

**Approach:**
1. Add the three collections with the persistence-lineage constraints and service-only append hooks.
2. Implement save/verify/confirm under the command protocol, including same-order relation checks and expected head/latest-verification/confirmation comparisons.
3. Persist failed commercial verifications as readable evidence; do not append verification when its own storage/transaction fails. Store source failure as a failure result only when the transaction remains usable; otherwise abort and report failure.
4. Protect audit-linked user deletion and add additive migration/types without unrelated generated schema churn.

**Execution note:** Establish real-database fault and race tests before relying on mocked transaction outcomes.

**Test scenarios:**
1. Save draft, failed verification, corrected successor, valid verification and confirmation preserve every original row, actor, timestamp and frozen body.
2. Exact actor/key replay returns the same result before stale-base/current-source checks; a changed payload with that key conflicts. Fresh-key creation with the same known intake tuple points to the existing order. Different explicit references with identical 30-piece content stay independent.
3. Race two saves from one base, save versus verification, verification versus confirmation, and two confirmations. At most one conflicting intent commits; same confirmation replay produces one commitment.
4. Modify the draft while a verifier tab is open; reject its stale command. A verifier for a different order/revision cannot be used to confirm this order.
5. Confirm commercially invalid or unsupported input fails. All missing capacity permits a reasoned human decision with unverified qualifications; no reason/required acknowledgment fails. Expiry after the panel opens rejects an unacknowledged newly stale scope without appending a receipt; a fresh informed intent succeeds and retains stale/unverified qualifications in its receipt.
6. Inject an append-hook exception after INSERT, null transaction, BEGIN contention and actual COMMIT lock failure. Compare all B2B rows before/after; no partial success, no leaked session and a subsequent exact retry can complete.
7. Denied Local API reads and writes for editor/baker/anonymous disclose nothing and change no rows. Forged service contexts, admin REST-style create, update/delete and access-bypassing Local API writes cannot bypass immutable hooks.
8. A user linked to any B2B evidence cannot be casually deleted. Read/pagination/pinned selection appends no rows. Confirming a new limited order leaves the existing confirmed 50 and all PLN/WRK/stock-related tables unchanged.

**Verification:** Actual SQLite constraints and rollback, not mocks alone, prove the lifecycle and cardinality. A generated migration exists and integrates into all-schema setup/teardown without changing older migrations.

### U3. Expose authorized actions and coherent history readback

**Goal:** Supply safe server boundaries and reloadable current/pinned order history.

**Requirements:** R3, R6–R8; AE5; KTD7/KTD8.

**Dependencies:** U1, U2.

**Files:** Create `src/features/b2b-orders/order.actions.ts`, `order.actions.test.ts`, `read.ts`, `read.test.ts`, `src/app/(app)/b2b-orders/page.tsx`, `src/app/(app)/b2b-orders/[orderKey]/page.tsx`, and `src/app/(app)/b2b-orders/loading.tsx`; extend `src/tests/b2b-orders.integration.test.ts` for projection behavior.

**Approach:**
1. Follow `src/features/workforce/workforce.actions.ts` for current cookie authentication, with a separate guard for each operation and strict minimal DTOs.
2. Distinguish publication metadata failure, valid empty options, not-found, permission denial, validation, conflict and unconfirmed persistence under `validation.ts`.
3. Page metadata by 20 and load only required immutable bodies. Detail selection uses `?revision=<id>&verification=<id>` and preserves it when paging history.

**Test scenarios:**
1. Every action denies before protected source/DB work for anonymous, editor and baker; injected client actor/result/context fields are rejected.
2. Metadata source throw is „Nie udało się odczytać źródła”; successful zero publications is „Brak dostępnych publikacji”. Neither manufactures selectable SKUs or capacity.
3. A pinned older revision and its verification remain exact after a successor and after recipe/contract form changes; foreign-order IDs give not-found without body leakage.
4. Over 20 revisions/checks remain reachable through pagination without hydrating every old source excerpt. List rows contain no contacts, correspondence or commercial body.
5. Commit succeeds but the response projection fails: return no false success, retain original identity for replay, and show that the recovered receipt is an original result rather than a new transition.

**Verification:** Readback is coherent and read-only; current session authorization covers all exported actions and route data loads.

### U4. Build the actual Polish operator forms and confirmation screen

**Goal:** Allow a keyboard/touch operator to complete both intake modes without editing JSON.

**Requirements:** R1–R7; AE1–AE5; input contract; `docs/design-system.md#ui-accessibility`.

**Dependencies:** U1–U3.

**Files:** Create `src/features/b2b-orders/components/OrderWorkspace.tsx`, `OrderWorkspace.module.css`, `CustomerSourceForm.tsx`, `OrderItemsForm.tsx`, `ContractForm.tsx`, `CapacityChecksForm.tsx`, `OrderEvidence.tsx`, and `OrderWorkspace.test.tsx`; modify `src/components/Header/index.tsx`, the navigation owner imported by `src/app/(app)/layout.tsx`, without restructuring the shell. Reuse `src/components/{Button,InputField,PageLayout}` and existing tokens.

**Approach:**
1. Provide native labeled fields/selects, add/remove line rows with stable IDs, explicit agreement interpretation selectors, and one shared typed state for either intake mode.
2. Keep the minimized source excerpt visible beside manual transcription; do not parse email automatically or render HTML.
3. Separate „Zapisz szkic”, „Zapisz weryfikację” and „Potwierdź zamówienie”. The final panel shows saved version, verification, exact contract values, capacity limits/missing scopes and the decision before submission.
4. Dirty edits disable verify/confirm of the displayed saved state until saved or deliberately discarded. Ambiguous writes retain the exact pending command/key and block new mutations until replay/readback resolves them; never regenerate a retry key automatically. A known KTD6 qualification conflict instead refreshes the preview and requires new acknowledgments and an explicit new intent/key, because the server has confirmed that this intent appended no receipt.
5. Show immutable selected history and confirmed detail as read-only. Source errors, conflict reload, pending, empty and denied states use readable Polish text and preserve entered values.

**Test scenarios:**
1. Covers AE1/AE2. Enter customer, contact, deadline, requested items and agreement through actual controls; see all three bad-line issues, correct them and complete the three separate actions.
2. Paste a plain-text email excerpt, manually enter fields and save; history shows the selected source. Script-like text is escaped and does not execute.
3. An untouched price/MOQ/interpretation selector remains missing, not prefilled from a recipe/example. Changing requested unit or contract basis shows a field issue rather than rewriting either value.
4. Covers AE3/AE4. Three missing check forms keep the unverified label through confirmation; residual 20 for new 30 shows a warning. A quantity/deadline edit requires a new saved revision and verification. A check expiring while the final panel is open returns a refreshed preview, records no success, and requires acknowledgment of the newly unverified scope before a fresh confirmation intent.
5. A pending/timeout double click sends one intent; retry uses the same key/content. Conflict and permission expiry show no success and retain local input. A successful old replay synchronizes the current projection before editing resumes.
6. Pinned revision/check links point to that evidence, not the latest draft. Pagination preserves selection; confirmed detail offers no amendment/issue/cancel controls.
7. Keyboard traversal, field error links, focus after submit failure, status announcements and stable accessible names work for repeated rows. Mobile, production tablet, desktop and high zoom retain all controls and textual qualifications.

**Verification:** Component interaction checks cover the actual form and pending-state behavior; later browser evidence exercises the built screens. CSS uses repository tokens, hard borders/shadows and existing media queries with no unnecessary motion.

### U5. Prove built HTTP access and populated recovery

**Goal:** Demonstrate the full synthetic flow through the built server and independently restored database.

**Requirements:** R6–R8; AE1–AE5; assurance `ass-integrity`/`ass-recovery`/`ass-release-evidence`.

**Dependencies:** U2–U4.

**Files:** Create `scripts/b2b-orders-smoke.ts`, `src/tests/fixtures/b2b-orders-smoke.ts`, extend `src/tests/b2b-orders.integration.test.ts`, and add `test:b2b:production` in `package.json`. Follow `scripts/workforce-smoke.ts` and its independent restored checker; do not broaden cleanup to caller-supplied databases.

**Approach:**
1. Own a disposable `5ciastek-b2b-smoke-*` directory/database, explicit migration target, generated secret/credentials and loopback port 3194. Provide an optional browser hold with a local mode-0600 credential file and owning-process shutdown/restore behavior.
2. Drive built actions using real cookie sessions and actual server action identifiers. Exercise pages, REST denial and role/session changes, not only direct service calls.
3. Make an independently populated pre-B2B database copy containing REC publication/history, approved PLN, INV revisions/runs/comparisons, OPS admission receipts and WRK revisions/publications. Restore-verify a separate pre-migration backup, apply the new migration via the guarded migrator, and compare old rows and relationships exactly.
4. Populate B2B revisions/checks/confirmation, stop writers, make a consistent backup and start a fresh checker process on a different restored file. Compare frozen history and exact replay; do not reuse the original Payload instance or only compare row counts.

**Test scenarios:**
1. Cookie-authenticated save/verify/confirm/reopen reproduces AE1–AE4 with a synthetic K-v1 fixture; no PLN forwarding or WRK/stock writes occur.
2. Anonymous, invalid/expired cookie, editor, baker and role-revoked administrator cannot use list/detail/pinned/action/REST/populated surfaces. Even admin direct POST/PATCH/DELETE to immutable collections is denied; GraphQL stays disabled.
3. Lost response followed by exact replay yields one confirmation; changed content with the same key conflicts. Two HTTP clients with the same expected base cannot commit competing results.
4. Pre-B2B populated upgrade preserves all old business rows, lock FKs and foreign-key integrity. Migration failure on a disposable copy preserves recoverability; guarded migration refuses an unknown/unconfirmed target and existing file without separate backup evidence.
5. Independent restored read shows exact requested/contract fields, publication metadata, source qualifications, failed check history, confirmation decision and replay receipts. Test every command kind's persisted replay, including an old successful request after newer draft/check state.
6. A second stopped-server restore after built/browser activity reads the final confirmed state, not just the original seed. Cleanup only deletes paths created and owned by this smoke.

**Verification:** Built HTTP and separate-process restore checks pass on explicitly disposable targets with sanitized output. Down migration is tested only on a disposable copy; operational rollback restores verified backup with compatible code, never drops real order evidence.

### U6. Record bounded evidence and actual-data release conditions

**Goal:** Leave accurate operating guidance and a canonical task receipt for the implemented increment.

**Requirements:** R9; task common-evidence contract; all implemented R/AE mappings.

**Dependencies:** U1–U5 evidence.

**Files:** Create `docs/architecture/b2b-orders.md`, `docs/verification/b2b-orders.md`; update `docs/index.md` and only the TASK-B2B-001 section in `docs/projects/b2b-orders.md` when actual implementation evidence warrants it. This plan does not update task state.

**Approach:** Document data shapes, typed input support/unsupported interpretations, command replay, history selection, source failure, outage handling and backup/restore. Record deployment/controller and B2B agreement approver as responsible for the actual-input and privacy decisions; no named individual or approval exists yet. The evidence receipt links canonical IDs, source SHA, date, exact checks/results and skipped checks.

**Verification scenarios:**
1. Each in-scope canonical AC has a test or actual UI/recovery receipt; the excluded PLN/issuance/automatic-capacity clauses remain qualified rather than marked complete.
2. A documented outage procedure says no receipt means no confirmed success: reconcile by the same key/history before a human manually recreates work, never by inventing capacity or re-importing blindly.
3. The actual-data gate identifies field purposes, legal basis, recipients/processors, access, retention/removal including backups and history, rights handling, operational capacity provenance and required owner approval. It assigns no invented universal retention, RPO/RTO, VAT rule or delivery cutoff.

**Test expectation:** No new product tests for these prose files; verify links, anchors, evidence references, language and truthful result claims.

---

## Verification Contract

These are future implementation checks, not results from authoring this plan. Use `.node-version`, lockfile installation and explicit disposable targets under the existing assurance policy. No production code, product tests or build were run to create this document.

| Check | Command / evidence | Completion signal |
|---|---|---|
| Static checks | `npm run lint`, `npm run typecheck` | No new failures in src/scripts/generated types |
| Domain and component behavior | `npm run test` | U1/U3/U4 cases and applicable recipe/PLN/WRK/OPS regressions pass |
| Real persistence and migration | `npm run test:integration` | U2/U5 constraints, actual failure/races and populated upgrade pass |
| Production build | `npm run build` | Target-stack build succeeds with the new routes/actions |
| B2B built smoke | Proposed `npm run test:b2b:production` | Cookie action/page/API checks and independent restored replay pass |
| Regression HTTP evidence | `npm run test:plans:production`, `npm run test:workforce:production`, `npm run test:sales:production` | Existing permissions/history unaffected by collection and user-hook changes |
| Dependency/secret controls | `npm run security` and existing CI secret checks | Actual applicability assessed; deviations name owner/reason/review date |
| Browser review | Owned B2B built smoke browser hold | Both intake modes, keyboard/focus, errors, history, phone/tablet/desktop, zoom and no-motion readability have actual receipts |
| Document checks | Relative paths, source anchors, REQ/AC trace and evidence SHA review | No stale approvals, unsupported coverage claims or actual data in artifacts |

The actor matrix is administrator = separate read/save/verify/confirm grants; editor/baker/anonymous/invalid session = deny all B2B operations. For every denial prove no protected body and no mutation. Test direct collection calls and populated relations as well as action/page access. Required actual failure proof includes source failure versus empty, append rollback, null transaction, lock contention, real commit failure, timeout reconciliation, stale bases and concurrent confirmation.

R9 remains a release gate after synthetic tests: the controller/deployment owner and responsible B2B/privacy reviewer must approve actual contact/commercial processing and operational handover. P0 applies before actual accounts/data; P1 additionally applies at actual production-event use; this increment records no production event. No synthetic fixture or green CI receipt substitutes for those approvals.

---

## Definition of Done

- U1–U6 deliver the bounded intake → verification → explicit confirmation → history flow, including typed customer/contact/items/contract/check forms.
- R1–R8 and the selected canonical AC clauses have executable or actual-browser evidence from the implemented source SHA. Unit-specific Verification fields hold; source/write failures and denied access remain truthful.
- The additive populated migration and independent restore prove exact historical values and replay for every command kind without damaging REC/PLN/INV/OPS/WRK relationships.
- Confirmed quantities, manual/unverified capacity labels and explicit decision history remain pinned; no automatic identity, fulfillment lifecycle, PLN/WRK forwarding or invoice/export mechanism appears in the diff.
- Required static, integration, build, HTTP, security and browser checks have actual recorded outcomes, including failures and skipped checks. Abandoned experiments, unused code and test-only production flags are removed.
- TASK-B2B-001 alone receives the mutable delivery receipt after independent review; canonical owner docs retain their broader behavior. R9 remains visibly unapproved until the responsible actual-data decision is recorded.
