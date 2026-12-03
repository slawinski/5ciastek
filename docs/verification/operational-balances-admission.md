# Durable sales CSV admission — executed evidence

Execution date: **2026-12-02**; the [source plan](../plans/2026-11-30-feat-sales-csv-admission-plan.md) was authored on the earlier continuation date. Scope: bounded TASK-OPS-001 / partial SAL-REQ-001/002/008 and SAL-AC-001/006. No stock, refund/return, correction, net/gross reconciliation, availability or daily/hourly/week-completeness claim. All fixtures/accounts are synthetic.

## Baseline and implementation

PR [#58](https://github.com/slawinski/5ciastek/pull/58) was rechecked with successful CI, no remote review comments, and `MERGEABLE/CLEAN`, then merged at **2026-11-30T17:14:31Z** as **944b1811c78a56e560e42eec02c1b00335fefbfe**. Implementation branch `feat/sales-csv-admission` starts at that fetched squash, excluding the previous feature branch's separate commit identities. Original root checkout and unrelated `docs/ideation/` remain untouched.

Backend U1–U3 is committed as **0a1ac38**. Initial fresh final-chain checks ran at that HEAD plus the owned U4/U5 patch; later unit/build/HTTP checks include the final history-link styling. The release PR supplies the final commit identity. No progress is written into the plan body.

The [new admission contract](../formats/kopiec-sales-csv-admission-v1.md) explicitly changes the transmission boundary. Preview still stays in client memory. Only confirmation sends the command to the server, which validates syntax, bounds, mapping, publication access and prior identities, then appends canonical rows and one frozen receipt in the same serialized SQLite transaction. Request replay is actor-bound, global source identity is not actor-prefixed, and accepted amounts reuse the existing exact-cents function. Immutable hooks additionally require the private service capability, a real active adapter session and matching actor. REST/bypass mutations are denied. History reads are administrator-only and paginated at 20 receipts.

## Executed commands

macOS, **Node 24.22.3**, npm **11.6.0**, Next **16.4.6**, React **19.3.1**, Payload/db-sqlite **3.94.2**, TypeScript **6.0.3**. Commands ran directly with explicit disposable database URIs/secrets. These are execution receipts, not an installed-control or real-data release declaration.

| Check | Actual result |
|---|---|
| `npm ci` | Passed after targeted advisory remediation described below; final install audit 0 |
| `npm run lint`; `npm run typecheck` | Passed on the final UI/harness source |
| `npm test` | **245 passed / 40 files**, no skips |
| `npm run test:integration` | **8 passed, 0 skipped**; extended populated-copy migration case also rerun directly and passed |
| `npm run build` | Passed on final link-styled UI with explicit synthetic build configuration; an earlier cold build reported a warning summary, later full builds compiled successfully |
| `npm run test:sales:production` | Passed real metadata/admission/read/list/page/REST role checks, stable-key and cross-batch classification, plus separate-process restored exact receipt replay and unchanged legacy records |
| Existing recipe/scenario/PLN production smokes | All passed after the patched lockfile installation |
| UI detector | `[]` for the preview/receipt components and shared feature CSS; not rerun after finishing changes |
| Security audit | Final patched lockfile reports **0 vulnerabilities**; tracked-path secret-pattern scan is recorded at publication, not inferred from npm audit |

The generated Payload migration/type commands used the installed 3.94.2 tooling. New migration `20261202_173815_sales_admissions` has a matching JSON snapshot and generated types. Inspection found unrelated regeneration of old plan-lock `NO ACTION` FKs as `CASCADE`; this was removed from the **new** TS and snapshot. Old migration files were not edited. The resulting SQL creates only the two admission tables/indexes; no shared lock-table rebuild occurs. The populated-copy test preserves recipe/publication, approved plan, scenario runs/comparison rows and exact lock FK definitions through the confirmed wrapper. Its pre-migration backup is independently read before use. Disposable down/up and foreign-key checks pass. The REC test now unwinds the new tables before its older-schema destructive round trip.

### Dependency advisories — found and remediated

The initial fresh install reported **two** newly available advisories, not zero: `cross-spawn` critical [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) (Windows batch command injection), and `ws` high [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) (automatic-pong memory exhaustion).

`npm explain` traced cross-spawn to ESLint's development path and ws to Payload/libSQL plus jsdom. Actual exploitability through this application's endpoints was not claimed. Compatible lockfile-only resolutions were updated **cross-spawn 7.0.6 → 7.1.2** and **ws 8.21.0 → 8.23.1**, with no manifest/new package change. npm's unrelated pruning of the existing optional `@types/trusted-types` peer entry was reversed, preserving the earlier CI repair. Fresh install/lint/types/unit/integration/build and all four production smokes passed again; final audit is 0. No vulnerability waiver was invented.

## Distinguishing acceptance and failures

- **U1 / R2–R5:** the missing admission schema and a real `accepted` versus expected `duplicate` failure were observed before implementation. Historical tuple/publication/zone classification now precedes new totals. Independent location/channel/publication variations preserve exact sums. Forged client totals/actor fields, oversized commands and malformed zone are rejected.
- **U2/U3 / R3–R8:** real migrated SQLite proves 5400 cents; same-key identical replay; different author/content under that key conflicts; new-key identical import contributes 0; changed quantity conflicts; mixed/invalid/zero receipts are explicit. Source read, canonical-row after-append, receipt after-append and actual reader-blocked COMMIT failures leave exact raw rows/receipts unchanged. A retry succeeds once. A replay of an already committed receipt still succeeds while a fresh publication read is faulted. Concurrent independent transaction connections leave one canonical identity and one accepted contribution; retry gives a duplicate. Saved receipt fields survive recipe renaming.
- **Access/audit:** anonymous/editor/baker service, action, list, detail and REST denial; direct and access-bypassing append/update/delete, JSON authority and fabricated transaction IDs fail. Exact hook 403 is distinguished from successful mutation. Audit-linked self/bulk/bypass deletion is denied; unrelated eligible deletion succeeds. Unknown source/mapping does not create a product.
- **U4 / retained preview findings:** file handlers capture the File then immediately clear native selection; A → paste B → select A was exercised again with an empty native selection and correct replacement. The old clear-race test now resolves **nonempty** CSV and awaits React completion; stale A resolving/rejecting while B remains pending preserves B's reading state. The earlier preview's #2/#3 findings remain historically recorded, with this later implementation as their disposition.
- **Verification failures:** the initial Local API list-denial fixture incorrectly expected an empty list where this boolean ACL returns 403; it was corrected to require the actual denial without changing runtime protection. The populated comparison fixture initially used a non-UUID key and was corrected to the existing comparison contract. A browser locator compared CSS-uppercased heading text with a case-sensitive accessible-region name; accessibility-tree inspection showed the successful save and the corrected locator completed the flow. None was treated as a passed original assertion or fixed by weakening application behavior.

## Actual built-browser boundary

The integrated Playwright browser used the owned loopback **3196** synthetic server and real login/session endpoints. Credentials were not printed. New source `QA` exercised a fresh identity after the initial HTTP fixtures:

| Point | Canonical rows | Receipts | CSV-bearing requests |
|---|---:|---:|---:|
| Before file/paste/mapping | 2 | 4 | 0 |
| After preview, before confirmation | 2 | 4 | **0** |
| After keyboard Enter on confirmation | **3** | **5** | **1** |

The receipt reported **1 accepted / 1 duplicate / 2 conflict / 2 error**, **3 pieces / 54,00 PLN**, and a textual partial qualification. Its history link reopened `/operational-balances/5` with the same frozen result. Returning to the list showed that receipt, started an empty local preview, and reimporting the same rows created receipt 6 with **0 new / 2 duplicates / 2 conflicts / 2 errors / 0,00 PLN**, explicitly stating that no new row was added. This is a known zero of **new admission**, not an empty sales day or complete report.

Desktop **1440×1000**, phone **390×844**, tablet **768×1024 at 200% CSS zoom**, reduced motion: screenshots inspected, no document horizontal overflow; the receipt table remains a named focusable scroll region usable with keyboard. Local files: `sales-admission-desktop.png`, `sales-admission-phone.png`, `sales-admission-tablet-zoom.png` under the approved temporary directory. They precede a finishing change making history links underlined and touch-spaced; final follow-up inspection is separately recorded before shipping. No screen-reader, physical-device or native-toolbar-zoom audit is claimed.

There were no unexpected warnings/errors on the saved receipt route; the initial anonymous recipe request returned its expected 403. When the owning server stopped, the final database was copied to an isolated restore target. A **new process** read exact bodies/actor references/statuses/amounts, replayed the original command without increasing counts and compared all saved rows. Original legacy tables remained unchanged. Owned server, credentials and database directory were cleaned.

## Operations, ownership and remaining scope

The server-action transport cap is now 8 MiB for JSON escaping; authenticated command limits remain 1 MiB CSV, 1 MiB encoded mapping and 5,000 records/mappings. Existing origin/CSRF checks are unchanged. Metadata/normal preview does not transmit CSV automatically. Deployment capacity, source aliases, actual gross/net provenance, customer-data exclusion, purpose/retention and backup cadence remain application-owner real-use decisions under the existing assurance policy. No actual-data approval, branch protection activation or compliance certification is claimed.

Use the existing confirmed migration/verified-backup wrapper and the [operating notes](../architecture/mvp-zero.md#operations). Down is destructive and disposable-copy-only; restore a verified stopped-writer backup with matching code for operational rollback. Historical preview-only documentation is preserved as evidence of that earlier boundary, not retroactively called a saved import.

TASK-OPS-001 stays **in-progress**. Corrections, refunds/physical returns, stock movements and complete time-bucket/availability reporting remain future increments. These receipts establish the bounded saved-admission path, not full SAL/STK acceptance or measured business savings. Review/PR/current-head CI are recorded only once actually completed.

## Completed review and concurrency proof — 2026-12-03

Full review of **851272b0e7bbc7d29d587e19d2b4919c8d7aa1f4** completed with 12 local lenses, a separate merge pass and independent validation. No different-provider CLI was available; confidence was not promoted for same-family agreement. Review receipt: `opencode/admission-review/review.json` in the approved temporary directory.

The single actionable finding was **P2 #1, confidence 75**, with testing/adversarial corroboration: the original concurrency test accepted an arbitrary losing rejection and did not race the same request key. It was a proof gap, not a demonstrated runtime admission defect. The caller applied the mechanical test fix after checking the original evidence:

- Every overlapping identity outcome must now be a truthful accepted/duplicate receipt with exact totals, or the exact APIError 409 contention message. A contention loser retries its **original** command and key; identical replay leaves raw rows/receipts unchanged.
- Concurrent identical same-key calls produce one canonical row and one batch. Resolved calls equal the committed receipt; only documented contention may be retried.
- Concurrent reuse with changed content or actor rejects, and a deterministic follow-up requires the explicit key-conflict error, no disclosure DTO and unchanged rows. The authorized command still replays its identical receipt.

The expanded real SQLite integration test, lint and typecheck passed after this test-only change. The prior 245 unit/8 integration/build/HTTP receipts remain tied to their sources; no runtime behavior changed for this finding. The final history-link styling inspection remains the next browser check, not an inferred pass.

Report-only coverage limits remain: maximum-row database/browser capacity and chunk boundaries; 20/21-receipt pagination; existing administrator-cookie revocation; maximum escaped/multibyte transport; raw-command versus decoded quoting/mapping-order cases; end-to-end response loss after an actual COMMIT; and additional UI unmount/last-receipt failure variants. Review inspected the relevant guards without establishing a defect. These limits do not establish deployment capacity or actual-data readiness and are retained for follow-up rather than labelled executed.

### Final current-UI check

Review fix commit **66e0eb6** changes only the test and evidence, not the runtime reviewed at 851272b. The final built-browser follow-up completed on **2026-12-03**: administrator login, `/operational-balances/1` frozen 54 PLN receipt, keyboard Enter to its history list, then Enter to reopen the same receipt. History links had computed underlines, **44 px** target height on desktop/phone (**88 px** under 200% CSS zoom), visible native focus and no document horizontal overflow at 1440×1000, 390×844 and 768×1024/200%. Screenshots `admission-final-desktop.png`, `admission-final-phone.png`, `admission-final-tablet-zoom.png` were captured; desktop and phone were visually inspected. This supplies the finishing-style follow-up that the earlier screenshots did not prove.

The final hold also passed real built page/action/REST checks and, after its owning process stopped, the separate-process restored receipt replay, exact admission-row equality and unchanged legacy records. Its generated credentials/owned DB were cleaned. Local transcript: `opencode/admission-final-browser.log`. These are synthetic browser/restore results, not a physical-device, screen-reader or operational backup approval. No actionable review finding remains unapplied; CI for the new PR remains a separate observed result.
