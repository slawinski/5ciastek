# Manual workforce scheduling — verification

Date: **2026-12-03**. Scope: bounded TASK-WRK-001 manual Worker/ShiftPlan flow under the [plan](../plans/2026-12-03-feat-manual-workforce-schedules-plan.md). Synthetic people/accounts only. Actual attendance, LaborSegment, payroll/costs, absence/leave, exports and recommendations are not implemented. AC-006 is planned-time/payment qualification only; AC-012 is the formal-use boundary, not a delivered export/compliance claim.

## Baseline and executed checks

PR [#59](https://github.com/slawinski/5ciastek/pull/59) was rechecked with successful CI and merged at **2026-12-03T10:28:36Z** as **0d2d5d6523be1347361c76f0605b45cc8aff83df**. Branch `feat/manual-workforce-schedules` starts from that fetched squash, excluding the previous feature branch's separate identities. Core implementation is **d4d785d**; subsequent QA fixes are qualified separately. Original root checkout and unrelated `docs/ideation/` remain untouched.

macOS, **Node 24.22.3**, npm **11.6.0**, Next **16.4.6**, React **19.3.1**, Payload/db-sqlite **3.94.2**. No dependency or lockfile change was required. Owned OS-temporary SQLite databases and generated secrets were used; no actual worker data or legal approval was supplied.

| Check | Executed result |
|---|---|
| U1 proof-first | Four missing-module suite failures before implementation; then DST/schema/interval/snapshot tests passed |
| Full unit suite | **262 passed / 48 files** after the QA regression additions |
| Integration | **9 passed, 0 skipped**; extended populated-copy test separately passed |
| Lint/types | Passed after correcting a test-only unsupported matcher option and smoke Response inference annotation |
| Build | Passed; `/workforce` and detail route built on the installed stack |
| Workforce production smoke | Passed save/publish/successor/cancel/history, stable replay, missing/invalid/expired session, editor/baker and REST mutation denials; an already-issued admin cookie was denied after role downgrade, then restored for remaining checks |
| Separate-process recovery | Exact bodies, receipt chain, saved-command replay and foreign keys passed; populated legacy records preserved |

The core test initially expected four Workers by removing an unpublished fifth. It was strengthened to remove the published v1 Worker from a five-person successor, then verified that v1 remains unchanged. BEGIN unavailable, real reader-blocked COMMIT and injected after-append faults leave exact raw rows/receipts unchanged. Save/save and publish/cancel races allow one committed state transition with explicit conflict; old successful publish/cancel retries do not reactivate old versions. A fresh key for an already-published target does not append another fact. Reads add no domain records. Unauthorized and access-bypassing mutations fail; historical actors cannot be deleted.

The installed generator created matching types/SQL/snapshot. Unrelated legacy plan-lock `NO ACTION` → `CASCADE` regeneration was removed from the **new** delta/snapshot; old migration files were not edited. Nullable unique publish/cancel reference columns permit publish and cancel against the same revision without weakening one-publish/one-cancel identity. A populated pre-WRK copy contains genuine recipe/publication, approved PLN, scenario runs/comparison and sales admission records. Its independent backup readback precedes confirmed-wrapper migration; exact legacy rows and lock FKs survive. Destructive down/up is tested only on a separate copy; the source history remains intact.

## Actual operator-form flow

The integrated Playwright browser used the built loopback server on **3195** and real authenticated endpoints. The new schedule was authored through typed form controls, not seeded snapshot JSON:

1. Named a synthetic schedule, entered owner alias/role/engagement, known availability 06:00–14:00, one shift with explicit Warsaw offsets, and a 09:00–09:30 explicitly unpaid break.
2. Keyboard Enter saved v1, navigated to its canonical detail URL, then published v1. The frozen result showed **8 h gross / 7.5 h net / 7.5 h paid by the declared rule / 7.5 h known availability overlap**.
3. Added a second person and shift plus a confirmed skill; saved v2 while official v1 remained. Added through five people using the same forms and saved v3.
4. Removed person 1 and that person's shifts from the next draft, saved v4 with four people, and verified official v1 still contained the old person/content.
5. Entered a cancellation reason and cancelled official v1 **while v4 existed**. Pinned v1 remained readable with its original Worker and no mutation form. Returned to the saved head and explicitly published v4.
6. Entered a wrong winter offset and attempted save: Polish field error focused `wrk-shifts-0-start-local`; official v4 remained unchanged. Restored the offset and exercised day/week/month lists with explicitly whole-schedule totals.

The missing-availability/skills states remained qualified, not full availability. Source alias/person IDs are snapshots per schedule, not an installation HR identity. No employee rules were inferred from engagement; no WorkSession, cost or anonymous labor fact was created.

## QA findings and evidence boundaries

- **Version-labeled recent link:** actual clicking a v1-labeled recent link arrived at the editable v4 head. A new component regression failed (`/workforce/G` versus expected `?revision=1`); the link now pins its record ID.
- **Pinned history pagination:** a regression failed because next-page navigation dropped `revision=1`; paging now preserves the selected read-only version.
- **Inner horizontal overflow:** initial screenshots had no document overflow but revealed an inner PageLayout scrollbar. Measurement found a 327 px grid container with 358 px children. A temporary diagnostic grid/legend rule removed all overflow in-browser; the source now uses `minmax(0,1fr)`, bounded direct children and wrapped legends. This diagnostic is not itself a final-source visual pass; the rebuilt-source check is recorded separately below.
- Publication notices now distinguish record IDs from displayed version numbers. Checkbox labels have a 44 px target; normal forms, focus, loading/disabled and error states reuse existing tokens/controls.

Initial screenshots `workforce-desktop.png`, `workforce-phone.png`, `workforce-tablet-zoom.png` were captured under the approved temporary directory; desktop/phone were inspected. Those images precede the grid fix and are not passed as final-layout evidence. Initial actual sizes were 1440×1000, 390×844, 768×1024/200% CSS zoom with reduced motion. There were no unexpected preview console warnings/errors; anonymous recipe login returned its expected 403. Native toolbar zoom, physical devices and screen readers are not claimed.

The rebuilt-source follow-up used a fresh owned browser-hold fixture on port 3195. Clicking the v1 recent link reached `/workforce/HTTP-G?revision=1`, displayed the historical version and omitted mutation forms. Returning to the current head, measurements found no document or inner scrolling-container horizontal overflow at 1440×1000, 390×844, and 768×1024 with 200% CSS zoom and reduced motion. Final screenshots are `workforce-final-desktop.png`, `workforce-final-phone.png`, and `workforce-final-tablet-zoom.png` in the approved temporary directory; the phone image was inspected. History pagination preservation is covered by the component regression, not this two-version browser fixture.

The simplification pass reviewed reuse, quality, efficiency, test value and comments without changing production code or proof tests. Lint, typecheck, 19 focused tests across nine files, five workforce/recipe integration tests with none skipped, and branch diff whitespace checks passed in that pass. Adjacent recipe, scenario, production-plan and sales production smokes also passed; the limited tracked-file security scan covered 574 paths and npm audit reported zero vulnerabilities.

The first independent review attempt returned **failed before reviewing** because its delegated context lacked native reviewer dispatch/collection tools. A subsequent parent-orchestrated review completed as **Ready with fixes**, run `workforce-review`, against `d4d785d` plus the staged/unstaged QA tree. Only security and maintainability completed independent leaf reviews; eight other reviewer launches hit usage limits and their lenses were completed in the parent context. No different-provider CLI was installed. This is explicitly reduced independent coverage, not a full independent-review claim. The temporary review receipt is `/var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/workforce-review/review.json`.

Its sole actionable finding, **P2 #1: missing recent-version pagination**, was independently validated. After 20 newer revisions an older schedule could become undiscoverable through the UI despite remaining stored. The new bounded page-one/middle/final-page regression failed before the fix, then passed with all seven workspace tests. Commit **24d3321** adds previous/next links using the existing page query. Lint, typecheck and a production rebuild passed after that fix. QA history/layout fixes and initial architecture/evidence are in **c91858d**.

The final built browser run used that rebuilt source and the integrated Playwright driver on loopback **3195**. Twenty real form saves extended the synthetic fixture from v2 through v22. The recent list then exposed page 2, its previous link returned to page 1, its next link was correctly absent on the last page, and the v1 link opened read-only history. Paging that history reached `?page=2&revision=1` without changing the displayed version. Screenshots `workforce-pagination-desktop.png`, `workforce-pagination-phone.png`, and `workforce-pagination-tablet-zoom.png` record the new navigation; the phone image was inspected. Document and inner-container horizontal overflow remained absent at the same three sizes/zoom settings. After stopping the owned server, separate-process restored bodies/history/replay passed again.

| Browser route | Result | Scope |
|---|---|---|
| `/` | Pass | Root served and shared header rendered |
| `/workforce` and `?page=2` | Pass | Recent pagination and bounded last page; phone/desktop/tablet zoom |
| `/workforce/HTTP-G` | Pass | Typed form saves v3–v22; official v2 preserved |
| `/workforce/HTTP-G?revision=1` and `?page=2&revision=1` | Pass | Correct immutable version, read-only controls and preserved history selection |

No new workforce console errors were observed; existing anonymous recipe-publication retrieval returned its expected 403. No external human-verification flow was required. The browser run passed with no skipped affected route.

Review coverage limits retained for PR review: (1) no standalone publish/publish race regression, though save/save and publish/cancel run; (2) no dedicated ambiguous publication/cancellation component regression, though save replay and unmount cleanup run; (3) built HTTP denials do not separately cover unauthorized REST ID/populated/body reads or bulk mutations; (4) user deletion lacks publication-only actor and bulk-path discrimination; (5) append-authority tests use a forged capability and do not independently discriminate genuine capability with missing/fabricated/closed sessions or mismatched actors. These missing cases are not claimed as executed or as proven defects. No actionable review finding remains unapplied.

## Acceptance and release qualification

Pure tests prove Warsaw **7/9/8 h** nights, gap rejection, both overlap offsets, impossible dates, existing person and contained positive breaks. Overlapping 06:00–10:00 and 08:00–12:00 give **6 h**, not 8; a half-hour break in either removes it from the union. Known empty availability is known zero; unknown availability stays unknown. Unknown or contradictory paid/unpaid breaks leave paid time unknown; paid breaks do not reduce it. Display-zone/date filters do not alter frozen whole-schedule seconds.

Actual-worker purpose, privacy/retention, handover, applicable rules, deployment backup cadence and WRK-REQ-020 remain owner release gates. This is no formal-record/payroll/compliance approval and establishes no measured scheduling-time savings. TASK-WRK-001 remains in-progress with those external gates and with only the bounded AC portions above. Current-head CI is supplied by the PR checks; its result must not be inferred from local verification. Independent review coverage is limited as stated above.
