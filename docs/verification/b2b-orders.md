# Manual B2B orders: bounded local evidence

Receipt recorded 2026-12-04 for [TASK-B2B-001](../projects/b2b-orders.md#task-b2b-001), [implementation/operations](../architecture/b2b-orders.md) and [U6/R9/DoD](../plans/2026-12-03-2033-feat-manual-b2b-orders-plan.md#u6-record-bounded-evidence-and-actual-data-release-conditions). This is synthetic implementation evidence, not independent review or actual-data approval.

## Source and provenance

Host-supplied provenance: PR #60 had verified clean CI, then squash-merged on `2026-12-03T19:28:51Z` as `58c07df79744d9fb0c172f4eba1e24fc3e9af44d`. That is prerequisite evidence, not CI for this B2B change. Current units: U1 `ce36abb`, U2 `35138ef`, U3 `e7d0b33`, U4 `4bcc53c`, U5 `33ac931`. This documentation worker directly observed HEAD `33ac931dd98317794029dadb2d1272cdd0f8e76b` and a clean starting working tree; it did not rerun product checks or query GitHub.

Host reports a successful Next 16.4.6 build on Node 24.22.3 from U4 runtime source; no runtime source changed afterward. The inspected browser-hold log identifies HEAD `33ac931dd98317794029dadb2d1272cdd0f8e76b`, empty tracked runtime diff SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`, build ID `VnDW1Af-CTKRwzFsSEHCd`, and action-manifest SHA-256 `b1913f12a26bc946458d5dc41e6b974215293e42e69ea88ebee4c871e27120b3`. U5 adds the harness, not an unbuilt runtime change.

## Executed evidence supplied by the host

| Check | Recorded result and limits |
|---|---|
| `npm run test` | 323 tests / 56 files passed. |
| `npm run test:integration` | 23 Node integration tests passed, zero skipped. |
| `npm run lint`; `npm run typecheck` | Both passed. |
| `npm run build` | U4 runtime source passed, with build identity above. |
| `npm run test:b2b:production` | Built cookie actions, all command-kind replay/conflict, page/session/REST and bulk write denials, HTTP concurrency, qualified 50/30/20 and separate-process restored readback passed. |
| Populated upgrade/recovery | U5 passed exact pre-B2B REC/PLN/INV/OPS/WRK backup, upgrade and restored relationships/history; migration failure and down checks used copies only. Existing recipe migration-guard tests were reused, not duplicated. |
| Final browser-hold recovery | Inspected `b2b-browser.log` ends with `PASS: stopped-server final capture and separate-process restored readback (including browser changes when held)` after host signaled owner PID 21893. This is a final stopped-writer restore, not merely the pre-browser seed restore. |
| Shared production regressions | `test:plans:production`, `test:workforce:production` and `test:sales:production` passed, including their restored readback. |
| Security and dependency recovery | Initial audit reported DOMPurify 3.4.17 via Monaco 0.58.0 (GHSA-qm7q-q8h9-jg8q, GHSA-hrxw-jjj6-2g2j). Monaco's latest release still pins it, so a scoped override installs DOMPurify 3.5.1. Clean `npm ci --ignore-scripts`, dependency-tree inspection, production rebuild and B2B HTTP/restore smoke passed; audit then reported zero vulnerabilities. The existing trusted-types lock entry was preserved. Limited scan passed for 614 then-tracked paths. |

Source homes: [domain/component tests](../../src/features/b2b-orders/), [real service tests](../../src/tests/b2b-orders.integration.test.ts), [history tests](../../src/tests/b2b-orders-read.integration.test.ts), [populated recovery](../../src/tests/b2b-orders-recovery.integration.test.ts), [built HTTP smoke](../../scripts/b2b-orders-smoke.ts). Local native-worker receipts are OS-temp `opencode/b2b-u1-evidence.json` through `b2b-u5-evidence.json`; U1/U2/U5 receipts were inspected. U5's earlier “browser pending” entry predates the later host browser evidence below. Temporary artifacts are local corroboration, not durable CI artifacts or committed customer data.

## Actual operator browser evidence (host Playwright, port 3194)

- Starting from blank email intake, the host actually typed source `BROWSER/K/QA-EMAIL-1`, customer/contact, deadline `2026-12-10T06:00:00`, `Europe/Warsaw`, `+01:00`, and K-v1 terms A / 8 PLN net / MOQ 20 with explicit closed validity. B / 10 / 7 saved as v1; explicit verification showed independent SKU/MOQ/price issues, focus moved to SKU and confirmation was disabled.
- Corrected A / 30 / 8 was saved as v2 using Enter, explicitly verified, then explicitly confirmed with a reason and all three missing-capacity acknowledgments. The screen became read-only and retained “Wykonalność niezweryfikowana”. Pinned v1 record 9 retained B / 10 / 7 and had zero input controls. The source excerpt `<script>window.unwanted=true</script>` rendered escaped and did not execute.
- A second blank **form** intake `BROWSER/K/QA-FORM-1` was actually typed and saved as an incomplete 30-piece draft. Untouched price and MOQ stayed blank; no defaults or confirmation were fabricated. This is form-draft proof, not a second completed confirmation flow.
- A third editable order was seeded **only as a starting fixture**. The host actually typed OPT limited-source/version/check dates, deadline/full-mix scope and residual 20, then explicitly verified. The UI showed new 30 exceeding 20 with qualifications. Existing confirmed 50 was proved unchanged through HTTP; **no browser confirmation of this limited order is claimed**.
- Host checked 1440×1000 desktop, 390×844 phone and 768×1024 tablet with CSS zoom 200% / reduced motion: no document or structural layout overflow. Native text inputs naturally scroll long values and were excluded from layout failures. Desktop history and phone actual fields were visually inspected; current console had no errors. This is bounded evidence, not a comprehensive accessibility audit.

Final OS-temp screenshots: `b2b-history-{desktop,phone,tablet-zoom}.png`, `b2b-form-final-{desktop,phone,tablet-zoom}.png`, `b2b-form-fields-phone.png` under `/var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/`. Earlier `b2b-form-{desktop,phone,tablet-zoom}.png` captured a loading race and are **not final evidence**. The directly inspected log is `b2b-browser.log` in the same directory; screenshot observations above are host-reported, not a fresh inspection by this prose worker.

## Canonical coverage and remaining gates

| Canonical clause | Bounded evidence |
|---|---|
| [B2B-AC-001](../specs/b2b-orders.md#b2b-ac-001), B2B-REQ-001, B2B-REQ-003 | Actual blank email/form intake, separate save/verify/confirm, frozen history; form draft and email confirmation distinguished above. |
| [B2B-AC-002](../specs/b2b-orders.md#b2b-ac-002), B2B-REQ-002 | Independent B/10/7 errors and corrected A/30/8 through UI/HTTP; exact-unit, missing-value, deadline and unsupported-interpretation cases in domain tests. |
| [B2B-AC-003](../specs/b2b-orders.md#b2b-ac-003), B2B-REQ-004 | Manual missing-capacity decision retains unverified label. **PLN clause excluded**, owned by TASK-B2B-002. |
| [B2B-AC-004](../specs/b2b-orders.md#b2b-ac-004), B2B-REQ-004, B2B-REQ-005 | Typed limited check and HTTP 50/30/20; scope/expiry/revision qualification cases in domain/service tests. No reservation or automatic reduction. |
| [B2B-AC-008](../specs/b2b-orders.md#b2b-ac-008), B2B-REQ-010 | Service/action/HTTP denials, replay, actual transaction faults/races and restored receipts. **Issuance/export excluded**; no production timeout browser simulation claimed. |

The scoped dependency repair subsequently rebuilt as `on8dYrI1VjSn5lFUBiC0V`; its B2B smoke passed with action-manifest SHA-256 `8cd016ff48e91834660bcc878b06115e570217b8f4da5e81e8de573c33221f73`. Earlier browser screenshots are attributed to the earlier build, not relabeled as post-update evidence. The prose worker ran no product tests. Document checks cover relative links/anchors, source/claim consistency, Polish task language and the four-path scope; they do not substitute for product verification or current-head CI.

## Review and post-review checks

Simplification reviewed five lenses inline and preserved proof tests. It reused a parsed MOQ and removed a redundant comment; scoped 60 unit tests, 14 integration tests, lint and types passed. Full review run `b2b-review` covered base `58c07df` to `ada810f` plus those two changes. Initial general-delegate launches hit usage limits; two fresh independent reviewers on the available harness route then covered the ten selected lenses in grouped packets. A third independent UI reviewer inspected source and screenshots. This is three independent reviewers, not ten independently completed persona agents; no different-provider CLI was available.

Independent validation rejected the whitespace-identity/503 report because the upstream draft schema already trims those fields. It confirmed three UI issues and the smoke freshness concern below. Commit `856811f` fixes numbered agreement-row errors, stable `aria-invalid`/`aria-describedby` associations, and human-readable frozen qualification/line/unit readback. UUIDs and acknowledgment hashes remain secondary technical details. Five new component regressions failed before those edits, then 65 focused B2B tests passed. Host lint/types passed; a fresh production build and **328 tests / 56 files** passed afterward.

The final built browser used build `-ZY-ccYgwgbugAuuUMJjR` and action-manifest SHA-256 `6e03929f7293c423dadfb0e25b75d9f3b889fa99cb87e1bc80e99b5d08099844`, with the explicitly built uncommitted MOQ simplification. Two invalid agreement prices and a missing second publication produced separately numbered error links and actual control error descriptions. After correcting the form and explicitly saving/verifying/confirming, the readback showed `Pozycja 1 (SKU A)`, Polish units and the frozen required WRK/OPT/STK descriptions; token details were closed. Phone/desktop/tablet at the same sizes and CSS zoom retained zero structural horizontal overflow. `b2b-reviewed-{desktop,phone,tablet-zoom}.png` records that state; the phone image was inspected. Console errors: zero. `b2b-review-browser.log` confirms stopped-server final capture and independent restored readback after owner PID 72698 was terminated.

**Unapplied P2 review finding #1:** `scripts/b2b-orders-smoke.ts:54` does not independently bind its `.next` artifacts to current runtime source. It explicitly requires the caller's current build; CI orders build before smoke, and this run actually rebuilt before final browser/HTTP checks. A clean-worktree assertion was proposed, but that cannot prove build freshness and rejects valid freshly built uncommitted source. A proper build/source receipt needs its own design. The finding and proposed fix remain in the PR for reviewer judgment; no self-verifying freshness claim is made. Local full-browser coverage is manual plus component tests; CI automates HTTP actions, not browser rendering. Non-numeric history-query handling also lacks a dedicated regression. Current-head CI is supplied by the open PR's checks, not inferred here.

Final local `npm run security` passed its limited scan over **616 tracked paths** and reported zero npm audit vulnerabilities. During lockfile regeneration macOS omitted an existing optional trusted-types peer entry even though it remains in DOMPurify's dependency graph; the entry was retained for reproducible clean installs rather than accepting unrelated lock drift.

R9 / [TASK-ASS-005](../projects/engineering-assurance.md#task-ass-005) remains unapproved: actual controller/deployment owner, agreement approver and privacy/legal reviewer are unidentified. Field purposes, legal basis, minimization, recipients/processors, access, retention/removal across history/backups, rights handling, operational capacity provenance and handover need recorded approval before actual data. No retention period, RPO/RTO or legal acceptance is invented. Automatic identity (DEC-004), post-confirmation amendments/fulfillment (TASK-B2B-002; DEC-005 at its boundary), automatic capacity and metrics (TASK-B2B-003) remain outside this receipt.
