# OPS CSV admission preview — verification

Date: **2026-11-30**. Bounded first increment of TASK-OPS-001; synthetic data only. [Plan](../plans/2026-11-30-feat-sales-csv-preview-plan.md) and [format contract](../formats/kopiec-sales-csv-v1.md) define this preview. No durable import, stock balance, refunds/returns, availability, weekly completeness, demand, VAT reconciliation or real-POS compatibility is claimed.

## Source and boundaries

Baseline: PR [#57](https://github.com/slawinski/5ciastek/pull/57), merged **2026-11-30T12:36:52Z** as **193bdd0c1ef4486d37b1f11ce811765248d99840**, after successful current-head CI. Implementation: branch `feat/sales-csv-preview`, initial feature commit **d298e3046283d4923011ba65d6d8f0b7d39aad9c**. Subsequent changes extend tests and evidence; final shipping identities belong to the PR record.

The administrator's page and directly callable action use the same authenticated, actor-filtered metadata boundary. Only publication ID, version key and name leave the server. Anonymous, invalid-session, editor and baker requests return sanitized denial with no publication names, snapshots or draft markers. Ordinary recipe REST rights are unchanged.

CSV and mappings stay in browser memory. Source IDs are case-sensitive and never matched by name. Exact source identity conflict groups are excluded before sums, including invalid alternatives. Price/discount arithmetic uses integer cents and basis points, rounding half-up once per line. Whole-file bounds are 1 MiB UTF-8 / 5,000 records; malformed CSV or excessive totals produce an error, not partial totals. There is no sales persistence endpoint, collection, migration, import-success message or browser storage write.

## Execution and failures

macOS, **Node 24.22.3**, installed lockfile stack Next **16.4.6**, Payload **3.94.2**, React **19.3.1**. Dependencies are unchanged; the package addition is a script, not a dependency. Tests use newly allocated, owned OS-temporary SQLite targets and generated secrets/accounts. No real customer, worker or operational record was used.

| Check | Actual outcome on the feature implementation |
|---|---|
| Initial U1 proof-first run | Three missing-module suite failures before parser/schema/analyzer implementation |
| Focused U1/U2 + navigation | Passed 17 tests before the final additional edge cases |
| Full unit/component suite | 230 passed / 37 files initially; **234 passed / 37 files** after exact-money/file-order additions and the review-fix regression |
| Full integration | 7 passed, 0 skipped, including real migrated Payload metadata reads and preserved publication rows |
| Typecheck, lint | Passed after fixing smoke-script ProcessEnv/header typings; the initial typecheck failures were harness typing, not a product regression |
| Production build | Passed with explicit synthetic secret and absolute isolated build URI |
| `npm run test:sales:production` | Passed administrator allowed DTO and denied role/session page + direct action requests, followed by separate-process unchanged business-row readback |
| Existing recipe/scenario/PLN HTTP smokes | All passed, including PLN separate-process restored readback |
| Security | After staging all intended files: limited scan **525 tracked paths**, audit **0 vulnerabilities**; not an exhaustive security audit |
| Mechanical UI detector | `[]` for the new feature component and CSS |

No production behavior was weakened for a test. An initial browser assertion inspected the summary's nested `strong` text instead of the paragraph and falsely reported a missing 54 PLN total. Accessibility-tree inspection showed the correct total; the paragraph assertion then passed. An initial browser-credential bootstrap could not access Node imports in the browser harness; fixture authentication proceeded through a real login request without printing credentials. These were verification-tool issues, not application failures.

## Actual built-browser evidence

Playwright's integrated browser drove the built server on loopback **3196**, using the smoke's disposable administrator. The existing shell and publication metadata were real, not mocked. The sample was loaded through the file input, the plant zone entered, and P/CH explicitly mapped to `Chleb CSV · 1:1`.

- Six sample rows yielded **1 admitted, 1 duplicate, 2 conflicts, 2 errors**, with **3 gross pieces / 54,00 PLN gross after discount**, counted once.
- The unsupported net row and unmapped SKU had separate readable reasons. Removing/reinstating a mapping reclassified the preview without accumulation.
- Upload/paste, mapping and analysis generated **no browser network requests** after the workspace loaded. The test listener covered those interactions; authentication and metadata page loading are separate network operations. CSV was not sent to the metadata action.
- Keyboard Enter ran validation; malformed headers focused the error alert. Tab from the last mapping reached the named, keyboard-scrollable row table. Textual statuses did not depend on color.
- Clear removed input and totals; reload started with an empty preview. Component tests additionally cover late reads after clear, overlapping selections, read errors, remount and literal markup rendering.
- Desktop **1440×1000**, phone **390×844**, tablet **768×1024 at 200% CSS zoom**, reduced motion: screenshots inspected, no document horizontal overflow. The named table scrolls horizontally within its own region on small screens. CSS zoom is not a native toolbar zoom/physical-device audit.
- No unexpected browser console warnings/errors on the preview route. The initial anonymous recipe-login request returned its expected 403.

Local screenshots under the approved temporary `opencode` directory: `sales-entry-desktop.png`, `sales-desktop.png`, `sales-phone.png`, `sales-tablet-zoom.png`. These are local artifacts, not uploaded CI attachments. On shutdown the smoke's separate-process readback confirmed unchanged recipe/publication/plan/scenario rows and removed its owned database directory. The test explicitly excludes ordinary authentication-record changes from that business-state comparison.

## Acceptance trace and remaining work

| Plan requirement | Evidence |
|---|---|
| R1/R2 | CSV contract/sample, grammar and bounds tests, explicit offset/IANA temporal validation, real file-input exercise |
| R3 | Mapping tests and browser selector, fabricated-publication exclusion, minimal authorized DTO |
| R4/R6 | Exact 54 PLN and half-cent cases; unsupported unit/net/channel/quantities; row reasons, grouped totals, whole-file structural failures |
| R5 | All-order conflict exclusion including invalid alternatives; duplicate and numeric-spelling distinctions |
| R7 | Clear/reload/file-generation tests, zero CSV requests and unchanged business records |
| R8 | Mocked no-query denial plus real Payload and cookie-authenticated page/action denials |
| R9 | Actual responsive/zoom/reduced-motion/error-focus/table keyboard checks and existing design tokens |

Navigation coverage extends the existing `src/tests/navigation-modal.test.tsx` rather than creating a duplicate `Header.test.tsx`. No generic component, new role system or ingestion framework was introduced. The existing CI workflow now runs the focused sales HTTP smoke; passing it does not prove branch-protection activation.

Business benefit remains an unmeasured hypothesis: compare manual reconciliation minutes/corrections against preview-assisted work on the same file before claiming saved effort. No ROI or real-source compatibility was invented. Actual-data permission, source-specific contracts, durable idempotency/correction history, customer returns/refunds, stock movements and complete daily/hourly/week reporting remain separate delivery work. TASK-OPS-001 stays `in-progress`; this preview does not satisfy its full SAL/STK acceptance coverage.

## Completed review and follow-up

Full review (`sales-review`) completed with ten local lenses, a separate merge pass and independent validation. No different-provider CLI was installed; no cross-model independence is claimed. It confirmed three P2 findings, without a P0/P1 blocker. The raw review receipt is in the approved temporary directory at `opencode/sales-review/review.json`.

- **#1, confidence 100 — fixed:** an aggregate-overflow error used to hide the mapping selectors while retaining their offending mappings. A new regression first failed because the OTHER selector disappeared. Parsing and analysis failures are now separated: invalid CSV removes mappings, but valid CSV with excessive totals retains selectors and withholds results, allowing the operator to unmap the offending group. The full 234-test suite, lint and typecheck passed after the fix.
- **#2, confidence 75, single reviewer — unapplied:** the late-read-after-clear test resolves an empty buffer, so it cannot distinguish a stale nonempty read restoring cleared data. Strengthen it with nonempty UTF-8 and awaited React completion. No runtime leak was demonstrated; existing generation guards remain. The finding did not meet LFG's autonomous application threshold.
- **#3, confidence 75, single reviewer — unapplied:** after selecting file A and pasting B, reselecting unchanged A through the native chooser can fire `cancel` rather than `change`, leaving B in the preview. Proposed fix: capture the selected file and clear the native input value before reading it; then browser-verify same-file replacement. Native chooser incidence was not empirically reproduced. Until disposition, clear the preview before selecting the same file again. This finding also did not meet the autonomous threshold.

Report-only test gaps: independently vary location/channel/publication when checking aggregate group keys; exercise a stale read resolving/rejecting while the newer read is still pending. No security bypass was reported. The PR must retain both unapplied actionable findings for the reviewer's disposition; tests passing does not close them.

The review fix is committed as **085a05f**. A separate visual finishing review requested keeping the no-write qualification beside results after the entry notice scrolls away; that notice is now repeated at the result section. After this copy-only UI change, **234 tests / 37 files**, lint, typecheck and production build passed again. The final built-browser hold reran metadata action/page denials, reproduced aggregate overflow, successfully removed the offending OTHER mapping and recovered exact cents without resetting the CSV. It then repeated the six-row sample and desktop/phone/tablet-200%-CSS-zoom checks with no document horizontal overflow. Final screenshots: `sales-final-desktop.png`, `sales-final-phone.png`, `sales-final-tablet-zoom.png`; local artifacts only. On stopping the owning server, separate-process business-record equality passed again. These targeted final checks supplement, rather than relabel, the earlier broader browser record. No second mechanical detector pass was run.
