---
title: Synthetic Owner Dashboard - Plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Synthetic Owner Dashboard - Plan

## Goal Capsule

- **Objective:** The owner can tell what is known about the day, where each figure came from, and what was only planned.
- **Means:** A read-only dashboard backed by permission-scoped synthetic source reports (KTD1–KTD4).
- **Authority:** [TASK-AST-001](../projects/owner-assistant.md#task-ast-001) sets delivery scope; [AST and its source contracts](../specs/owner-assistant.md) own behavior; repository assurance and design policy govern access and presentation. Grounded on `feat/owner-dashboard` at `bc44535`.
- **Execution boundary:** Implement only after authorization to proceed. Stop rather than connect a real account/data environment, add an AI call, or claim actual operational evidence. The implementer records synthetic verification; the repository owner retains release approval.

---

## Product Contract

### Summary

Add a Polish daily owner dashboard with traceable demo figures and explicit gaps. Show what happened **in the synthetic example** separately from what was planned there.

### Problem Frame

Sales, waste, availability, margin, labor and equipment figures have different source owners and cutoffs. A single unexplained total can turn a permission denial, a missing observation or a planned reservation into an apparent operating result.

### Requirements

**Daily read**

- R1. Show sales, waste, stockout, contribution margin, work, overtime and equipment utilization for a named daily scope, without writes or a dependency on later modules or AI. [AST-REQ-001](../specs/owner-assistant.md#ast-req-001).
- R2. Give available figures a traceable source and version, date/period and timezone, source-specific as-of time, basis and limitations. Distinguish observed, planned and hypothetical values. [AST-REQ-004](../specs/owner-assistant.md#ast-req-004).
- R3. Distinguish unknown, unavailable and proved zero. Explicitly label the entire dataset and the observation framing as synthetic, not actual bakery results. [AST-AC-001](../specs/owner-assistant.md#ast-ac-001).

**Disclosure**

- R4. Authorize before retrieving source facts and before presenting figures, including aggregate inputs and citations. Denied data must not be inferable from a subtotal, comparison, or source reference. [AST-REQ-005](../specs/owner-assistant.md#ast-req-005), [AST-AC-005](../specs/owner-assistant.md#ast-ac-005) read-filtering portion only.

### Acceptance Examples

- AE1. **Covers R1, R2, R3.** For 20 June the permitted scope shows 100 units sold, 10 units wasted, 60 min stockout and 12 person-hours, with dated evidence. No costs for the selected period means no margin. No equipment events means unknown observed utilization. No AI, DEM or B2B is needed. [AST-AC-001](../specs/owner-assistant.md#ast-ac-001).
- AE2. **Covers R2, R3.** Sales coverage through noon, cost coverage through the preceding day, and 75% planned oven utilization are shown with different bases. The cost cutoff does not qualify today's margin. The plan does not fill the observed slot. A source link resolves only to evidence already authorized for this view. [AST-AC-004](../specs/owner-assistant.md#ast-ac-004).
- AE3. **Covers R4.** A session lacking a source grant cannot discover restricted amounts or source references anywhere in the response. A derived result relying on that source is withheld, not quietly recomputed as a full-scope result. Other granted metrics still work. [AST-AC-005](../specs/owner-assistant.md#ast-ac-005), dashboard only.

### Scope Boundaries

- Only deterministic source fixtures with invented business facts and disposable synthetic accounts. No production DB reads except the existing session mechanism in the synthetic environment; no operational collections, live adapters, imports, exports, public API, raw fixture downloads or new access administration. No provider, prompt, LLM, egress, recommendation, finance engine, or solver.
- Only day selection within a server-assigned synthetic scope. No multi-day totals, cross-scope picker, disclosure of payroll or B2B contacts, or new chart library. None is needed to verify the daily slice.

#### Deferred to Follow-Up Work

- Actual-source qualification and approval are separate. [TASK-AST-002–005](../projects/owner-assistant.md#task-ast-002) cover questions, handoff, measurement and growth separately. The owner choosing exact question wording is not a decision for this dashboard. [AST-ACCESS](../decisions.md#request-classification) and ASS release gates remain in force.

---

## Planning Contract

### Assumptions

- Demo defaults, not new business policy: `2026-06-20` as the fixed starting day, `Europe/Warsaw`, one invented location with one selected SKU/channel for the SAL figures and one oven for utilization. Work is for the named location, not attributed to the SKU. Use June 21 for source-confirmed zero and June 22 for no packets. `/owner-dashboard` and label `Panel właściciela` are local route/copy choices.
- Use explicit server-side grants for disposable administrator accounts as a local owner stand-in. This follows the investment scenario administrator-owner pattern without assuming every administrator can see every scope or defining production ownership. One synthetic administrator has the demonstration scope, a second has a narrower grant in that scope, and a third may exercise a disjoint scope in service-level tests. Use an explicit setup mapping from seeded account IDs to fixed demo grants in the isolated environment; absent/invalid setup disables access. Do not match personal identifiers, infer a grant from role alone, or accept grants from the browser.

### Key Technical Decisions

- KTD1. **Use a feature-local fixture adapter with a scoped read.** Author one small source packet per granted scope, day and metric family. Select allowed keys before opening report payloads. Scope each input by its owner and evidence kind; a fixture is not a live implementation of that owner. Reuse fixture isolation from `src/features/flow-map/fixtures.ts`, not its public delivery or playback. Consuming current CSV admission, planning, workforce or scenario records would widen the request and would not establish actual observations. No dependency on the OPT plan or a persistent EVT stream, so DEC-001/002 do not gate this slice.
- KTD2. **Use one request-local server loader.** Reuse the existing `/recipes` login and request-header session pattern from `src/features/demand-history/access.ts`; `src/features/investment-scenarios/access.ts` demonstrates server role plus resource scope. Resolve the synthetic grant from the authenticated ID and validate one strict calendar date (`YYYY-MM-DD`; missing uses default, invalid/repeated does not). Only the date is selectable; scope and source permissions are never derived from query input. Keep fixtures and reads server-only, render per request, and avoid shared caching or client-side source fetch/prefetch. No dashboard action, collection, REST/GraphQL endpoint or external citation route.
- KTD3. **Project an allowlisted result, not a redacted report.** Qualify each complete result against permitted packets before deriving it. Validate scope, period, units, version, coverage and basis; use fixed daily result slots with `available`, `unknown` and `unavailable` states. Known zero is an available value with the same evidence as any other figure. Known missing inputs may name their generic reason; denied or nonexistent restricted inputs share the same neutral `Brak dostępnych danych` result, with no restricted reason, counts, cutoff, labels, IDs or links. A granted read failure is `Źródło niedostępne`; failure of one packet does not discard other results. Render only authorized citations as same-page links to safe evidence cards built from that same result. A comparison or derived metric requiring any denied/incomplete input has no numeric result; do not subtract or sum restricted values before filtering. Cutoff displays represent coverage, not a guess about outage from age.
- KTD4. **Consume owner-qualified outputs, not new business calculations.** The fixture contract below fixes units and basis. Give observation and plan their own slots; carry provenance kind independently of the synthetic dataset flag. Accept ratios/money only with their source qualification; AST formats rather than computes domain totals or estimates. Do not combine planned with observed or infer one from the other. If hypothetical results are represented internally, preserve their kind and never map them into either slot; no hypothetical dataset picker in this slice.

### Synthetic Source Contract

Each packet carries domain/source label, synthetic report ID and revision, selected dimensions, period with timezone, coverage/as-of timestamp, evidence kind, unit, value or typed gap, basis and limitations. Use integer quantities/minutes/minor currency units in the fixtures and a qualified percentage from OPT. Provenance for an allowed but unavailable measure is limited to safe, authorized metadata; never attach a citation for a fact that does not exist.

| Daily measure | Contract and fixture basis | June 20 expectation |
|---|---|---|
| Sales, units and PLN | [SAL-REQ-006](../specs/sales-returns.md#sal-req-006); source-qualified completed units and PLN for selected SKU/channel through noon, explicit no returns in fixture. Label partial-day coverage, not total demand or a closed-day total. | 100 szt.; 1 000 PLN through 12:00 |
| Waste, units and PLN | SAL-REQ-006/STK-qualified discarded units, not leftover or discounted stock; PLN requires a separately qualified ECO valuation, not retail price. | 10 szt.; PLN unknown without loss valuation |
| Stockout minutes | [SAL-REQ-004](../specs/sales-returns.md#sal-req-004) / SAL-REQ-006; known in-hours unavailability for the one SKU/location, from 10:00 to 11:00 with explicit coverage. Do not infer outages from gaps in sales. | 60 min |
| Contribution margin, PLN | [ECO-REQ-006](../specs/economics-investment.md#eco-req-006); source-qualified revenue less stated variable costs for matching scope and period. No profit, cash-flow or implied zero costs. | Unknown; permitted cost coverage ends June 19, shown as prior-date basis, not June 20 costs |
| Operational work, person-hours | [EVT-REQ-006](../specs/production-records.md#evt-req-006) / [WRK-REQ-022](../specs/workforce.md#wrk-req-022); 720 reconciled, anonymous operational person-minutes at the location. No addition of scheduled hours, no headcount inference. | 12 roboczogodzin |
| Applicable overtime | WRK-REQ-022; consume only a separately qualified WRK output with applicable rule and period, not elapsed time minus a guessed norm. | Unknown; no applicable overtime input |
| Oven utilization, plan / observation | [OPT-REQ-007](../specs/optimization.md#opt-req-007) plan packet: 360 planned minutes / 480 available. [EVT-REQ-013](../specs/production-records.md#evt-req-013) observation requires confirmed occupation/release and a qualified availability denominator; planned holds and bake starts do not count. | Plan 75%; observed unknown |

### High-Level Technical Design

```mermaid
flowchart TB
  A[Owner opens dashboard day] --> B[Resolve session and server grant]
  B -->|Denied or auth unavailable| E[Render safe route state]
  B -->|Allowed| Q[Validate day and select authorized packet keys]
  Q -->|Invalid date| E
  Q -->|Valid request| S[Read only authorized synthetic packets]
  S --> P[Qualify and project daily result]
  P --> V[Render metrics and permitted evidence cards]
```

### Risks and Release Dependencies

- Treat fixtures as synthetic internal data under the same no-disclosure discipline as business-sensitive figures. Assets: figures, coverage and provenance, and session/grant identity. Entry point: the dashboard request. Anonymous/invalid-session callers and non-administrators see only generic denial; administrators without a demo grant also deny; granted synthetic administrators can read only allowed scopes/packets. No actor can write or approve through AST. Do not log account identifiers, inputs or report contents; a sanitized failure category is enough. Prove the permission boundary in U2 and U3, including response artifacts and consecutive requests with different sessions.
- No AST state, migration, backup or restore is introduced. Reloading is repeatable and read-only; a source failure is isolated, while auth/grant failure stops the entire read. Existing auth setup is used only with disposable demo accounts. The implementer owns the boundary evidence and reports residual risks with date/SHA. The repository owner must review those risks; the designated privacy/legal owner must assess any actual-use scope. [TASK-ASS-002](../projects/engineering-assurance.md#task-ass-002), [TASK-ASS-005](../projects/engineering-assurance.md#task-ass-005) and [P0/P1/P2](../engineering-assurance.md#poziomy-wdrożenia) apply as appropriate to later actual use. Actual producers, approved access scopes and privacy/retention evidence are missing for real-data release, not missing product decisions for the demo.

---

## Implementation Units

### U1. Define synthetic packets and qualified projections

- **Goal:** Supply deterministic, traceable metrics and independent gaps for an already-authorized input set.
- **Requirements:** R1–R3. **Dependencies:** None.
- **Files (new):** `src/features/owner-dashboard/contracts.ts`, `src/features/owner-dashboard/synthetic-sources.ts`, `src/features/owner-dashboard/projection.ts`, `src/features/owner-dashboard/projection.test.ts`.
- **Approach:** Implement KTD1/KTD3/KTD4 and the fixture matrix. Include a second date with a source-confirmed zero and a restricted packet with distinct invented value and evidence markers for U2. Compare same-scope inputs only. The projection takes only permitted source results; the route never imports fixture payloads directly.
- **Patterns:** `src/features/flow-map/validation.ts` and `src/features/fermentation-observations/projection.test.ts` for isolated validation and projection proof.
- **Test scenarios:**
  - Covers AE1 / AE2. The June 20 packets produce the four expected proof values, independent cutoff labels, unknown costs/margin/overtime and observed oven use, and 75% only in plan.
  - Confirmed 0 stockout for a fully covered day retains its units and citation; an uncovered day is unknown rather than 0. A mismatched period or invalid denominator does not produce a ratio.
  - A valid alternate cost/result packet for the same scope and period displays the supplied ECO contribution amount and basis; stale, incomplete or malformed input does not. A failed permitted source produces an unavailable slot while healthy independent sources remain visible.
  - A qualified synthetic equipment observation with occupation/release evidence and known availability appears only in the observed slot; a plan or hypothetical packet cannot fill it.
- **Verification:** Fixtures satisfy their contracts and the resulting projection has no fallback from missing evidence to zero or plan-to-observed promotion.

### U2. Enforce server session and source scope

- **Goal:** Ensure the dashboard fetches and returns only facts the current synthetic owner may read.
- **Requirements:** R3, R4. **Dependencies:** U1.
- **Files (new):** `src/features/owner-dashboard/access.ts`, `src/features/owner-dashboard/read-dashboard.ts`, `src/features/owner-dashboard/read-dashboard.test.ts`.
- **Approach:** Implement KTD2/KTD3 at the loader boundary. Accept request headers and validated date intent; resolve the permissions internally. Apply scope and source-family grants before invoking the scoped adapter and build only allowed result fields. Keep source/read errors fail-closed without including internal exception text.
- **Patterns:** `src/app/(app)/demand-history/page.tsx` and the session/access examples in KTD2.
- **Test scenarios:**
  - No session, invalid session, baker, unmapped administrator or auth failure does not read packets. Auth failure is retryable without exposing its internal cause.
  - Covers AE3. A restricted owner sees permitted sales but the adapter never reads denied sources. The DTO for a denied dependent metric equals the neutral missing variant and contains no restricted amount, version, cutoff, count or caption.
  - Cross-scope packets for the same day do not enter any amount or citation. Reloading after a different owner receives the full view produces only the current owner's result.
  - Repeated dates, impossible calendar dates and attempts to select a scope or source via request parameters cannot widen access. An accepted date with no facts has the empty view, not another day's result.
- **Verification:** Scoped adapter invocation and serialized output assertions independently prove retrieval and presentation filtering.

### U3. Render the Polish read-only dashboard and prove the route

- **Goal:** The owner can inspect a date and its authorized evidence on a phone or desktop.
- **Requirements:** R1–R4. **Dependencies:** U2.
- **Files:** New `src/app/(app)/owner-dashboard/page.tsx`, `src/features/owner-dashboard/components/OwnerDashboard.tsx`, `src/features/owner-dashboard/components/OwnerDashboard.module.css`, `src/features/owner-dashboard/components/OwnerDashboard.test.tsx`, `scripts/owner-dashboard-smoke.ts`, `src/tests/fixtures/owner-dashboard-smoke-users.ts`, `docs/verification/owner-dashboard.md`. Update `src/components/Header/index.tsx`, `package.json` and `docs/index.md` only for navigation, the smoke entry and usage/evidence links.
- **Approach:** Use `PageLayout` and the app shell. Add a Polish demo label, explicit date/timezone, linked source evidence, and separate `Plan` / `Wykonanie w przykładzie` slots. Use a labeled GET date control and static metric cards or semantic rows. Keep denial, retryable auth failure, empty date and partial results distinct. Reuse CSS Modules, tokens and media queries per [design](../design-system.md#ui-design); status must remain legible without color. Disable prefetch on the navigation entry as in the FER link. No mutation control or raw link.
- **Patterns:** `src/components/PageLayout/index.tsx`, `src/components/Header/index.tsx`, and `scripts/demand-history-smoke.ts` for an isolated built-server, cookie-authenticated flow.
- **Smoke setup:** Follow the temporary-target guard in `src/tests/fixtures/smoke-users.ts`; that seeder supplies only one administrator, so use a dashboard-specific disposable seeder for the full, restricted and unmapped administrators plus a baker. Pass newly created IDs to the child server in a server-only launch setting tied to the same explicitly confirmed disposable database. Do not select or persist the grant by email or hardcode database IDs. Outside the confirmed sandbox, or without valid launch configuration, deny before session lookup. Document local browser setup from the same isolated launch path, without credential capture.
- **Test scenarios:**
  - Covers AE1 / AE2. The authorized default date shows Polish synthetic framing, scoped figures and working same-page citations. Plan and observed slots cannot be confused. Empty/invalid dates and granted source failures are distinct from authorized zero.
  - Covers AE3. On a disposable built instance, directly request the route as anonymous, baker, fully granted and restricted synthetic administrators in sequence, then sign out. Verify authorized results and absence of forbidden markers in HTML and navigation responses, including after a full read and when URLs are reused. The denied evidence anchor is absent even if addressed directly. Confirm no AST API surface or operational writes are introduced.
  - Verify the route returns no metrics with missing or mismatched demo launch configuration, and an administrator without a fixture grant cannot read metrics even when the sandbox is active.
  - Verify navigation, date entry and source links with keyboard/focus. Inspect mobile, tablet, desktop and high zoom for readable values, provenance and denial states with no horizontal overflow or color-only cues.
- **Verification:** The normal and denied flows both work in the built app. Evidence records what actually ran and never shows account credentials or private markers outside the disposable fixture environment.

---

## Verification Contract

Implementation scope only: use `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`. Add `npm run test:owner-dashboard:production` for U3 against an explicitly disposable loopback instance with synthetic sessions only. The dashboard adds no persistence or integration requiring a restore drill. Record browser accessibility checks separately from HTTP smoke evidence. Report exact AE/AST coverage, date and source SHA, and distinguish unrun checks from passes. No AI redaction or operational source proof is claimed.

---

## Definition of Done

- U1–U3 supply the named metrics, proof cases, evidence and scoped denial behavior. The optional systems stay absent, unknowns remain unknown, and the synthetic plan never substitutes for the synthetic observed result.
- Document actual verification and limits in the planned evidence file; cite them from the task tracker only when there are receipts. Remove any experimental adapters or abandoned test scaffolding. Keep real-data release out of the result.
