# Production plans — local implementation evidence

Original implementation date: **2026-11-27**; review-fix verification: **2026-11-28**. Scope: TASK-PLN-001, PLN-AC-001–003/006–007 (R1–R8). Synthetic data only. No claim for PLN-AC-004/005, business savings, actual-data release or CI enforcement. The original receipts below precede the supplied completed review; final-tree receipts and retained findings are recorded separately below.

## Version, environment and isolation

- Deliberate base: fetched `origin/main`, **3641c31b5cc3f3c70396052c82fa524eeeab7bc8**. Its tracked tree matched the research checkout; no research-branch-only MVP-2 commits were included.
- Canonical implementation checkout: `.worktrees/approved-production-plans`, branch `feat/approved-production-plans`. Publication includes a byte-identical copy of the authorized [source plan and priority rationale](../plans/2026-11-27-1647-feat-approved-production-plans-plan.md). The original research branch and unrelated `docs/ideation/` remain outside this implementation checkout. The original checkout's `.gitignore` addition ignores worktrees; it is not part of the implementation commits.
- Runtime code and comprehensive checks: **dd5d9fee3e419b9cfd345b56c1cb0d7cedbf30df**. The subsequent evidence commit changes documentation only. The application's source is identical to `a11685d525d91f5084af930eee058caff8c2483d`; dd5d9fe corrects only the browser-hold smoke's final-state capture.
- macOS, Node **24.22.3**, npm **11.6.0**, installed Next **16.4.6**, React **19.3.1**, Payload/SQLite adapter **3.94.2**. `npm ci` reproduced the lockfile with no lockfile/dependency changes. The initial shell's 24.8.0 install emitted engine warnings; it was replaced by an executed Node-24.22.3 `npm ci` before verification. All authoritative checks used the required Node.
- Integration/HTTP tests allocate distinct OS-temporary files, secrets and accounts. No live DB or real account was used. Recipe/scenario/PLN built smokes use their own databases, with PLN on loopback port 3197. Browser holds were shut down and their owned directories cleaned after restore checks.

## Executed authoritative checks

The complete command chain was executed at dd5d9fe, with exit status 0, not inferred from files or previous runs. Raw local transcript: the session's approved temporary artifact directory, `opencode/pln-dd5d9fe-checks.log`.

| Command | Actual result |
|---|---|
| `npm ci` (Node 24.22.3) | Passed; no lockfile churn; audit reported 0 vulnerabilities |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | **212 tests, 32 files passed**; integration files excluded from Vitest |
| `npm run test:integration` | **6 tests passed, 0 skipped**, including REC, scenario and PLN migrated database suites |
| `npm run build` with explicit synthetic secret/database | Passed; both new routes and all existing application routes built |
| `npm run test:production` | Passed: migrated recipe HTTP login/publication/history/masses, contention recovery and bulk/role/privacy denials |
| `npm run test:scenarios:production` | Passed: existing v1/v2 save/reopen/recompute/comparison and ownership/forged-write denials |
| `npm run test:plans:production` | Passed: real publication → cookie-session save/reopen → approval → successor/history, independent counts, access denials, then separate-process restored readback |
| `npm run security` | Passed: limited secret-pattern scan of **500 tracked paths**, npm audit **0 vulnerabilities**; not an exhaustive security assessment |
| `git diff --check` | Passed before evidence commit |

Payload emitted its existing no-email-adapter warning in synthetic tests. This is not evidence of installed production email/recovery. No `release:validate` command was invented or claimed.

## Unit receipts and behavior evidence

| Unit | Implementation commits / evidence | Actual outcome |
|---|---|---|
| U1 | `f1c16d9`; `schema.test.ts`, `deadline.test.ts`, `snapshot.test.ts` | Missing-module red observed before implementation; positive integral/safe quantities, missing publication, stable item identity, frozen REC decimal masses, optional SKU absence, invalid calendars/zones/offsets, spring gap and distinct autumn occurrences pass. Missing starter composition keeps weighing masses and qualifications. Existing REC tests remain green. |
| U2 | `d64857a`; `production-plans.integration.test.ts` | Missing-service red observed; actual migrated SQLite now proves save/reopen, pinned publication after republishing, approval/successor/history, request replay/conflict, writer contention, concurrent commands and independent committed counts. Real shared-reader busy COMMIT plus after-append exception leave prior approval intact; same-command recovery creates one receipt. Baker/editor/anonymous/other-owner/forged-context and immutable mutation denials pass. Account lifecycle protects history. |
| U3 | `3d1cfc7`; `plan.actions.test.ts`, `validation.test.ts` | Missing-module red observed; authenticated actor, strict rejection of actor claims, Polish field paths, sanitized failure, missing-session/baker-approval denial and old pinned result distinct from newer current approval pass. Real session/HTTP proof is in U5, not claimed from mocks. |
| U4 | `24668d9`; `PlanWorkspace.test.tsx`, navigation regression | Missing-component and missing-navigation-link reds observed. Connected current/draft/history states, dirty-approval prevention, failed-form preservation, exact retry identity, role controls, stale load/save responses and display-only units pass. Real browser F1/F2, focus/errors, responsive and read-only checks executed below. Additional regression cases are in a11685d. |
| U5 | `a11685d`, `dd5d9fe`; migrated integration, fixture helper and production smoke | Populated legacy publications/scenario runs/comparison survive additive down/up on a disposable copy; confirmed wrapper migrates a populated pre-PLN copy; a full backup restores exact plan bodies/current/history in a separate process. Real HTTP tests cover expired/missing/invalid session, editor/other baker, private-source role downgrade, populated bodies, direct/bulk mutations and disabled GraphQL. Actual source-read/scaling failures do not save zero masses. |

All units change behavior or verify behavior-bearing work. Existing tests were inspected in REC scaling/publication, scenario transactions/ACLs, navigation and migrated recovery. New tests were added rather than treating mocks or prose as database/runtime evidence. Existing relevant suites were run unchanged except the legacy migration-order updates described below. No behavioral test was deliberately skipped.

### Failures found and corrected (not erased by later green checks)

1. Initial U2 test exposed an outdated expected approval identity in its competing-command fixture; fixed the fixture. A conflicting stale target can acquire a lock and still be rejected, while another writer receives a retryable busy conflict; the deterministic race proof starts the valid head contender first. No assertion assumes automatic retry.
2. Existing REC/scenario rollback tests removed older schema while the new PLN schema remained, removing required locked-document columns or leaving three tables behind. They now unwind PLN before earlier migrations and restore it after the scenario migration drill. Full regression suites pass.
3. A real populated `down` failed with `SQLITE_CONSTRAINT_NOTNULL` when generated SQL dropped revisions before required approval relationships. The new migration's down order now drops dependants first; populated down/up with foreign keys enabled and unchanged legacy rows passes. Historical migration files were not edited.
4. A new projection-interleaving regression failed with **Missing expected rejection**: the original multi-query read allowed a concurrent new head between revision and receipt reads. The recipient read now shares a serialized request transaction, with no append. The real interleaving writer is rejected and the consistent prior view is returned.
5. First HTTP smoke parsed Flight as independent JSON and misread a deduplicated `current` reference (`undefined !== 1`). Its plain-DTO decoder now resolves Flight references; application behavior was not changed to accommodate the test parser.
6. A browser hold's restore comparison initially used its pre-interaction seed even after a genuine UI successor save. The expected-state mismatch was a smoke-harness failure, not lost data. dd5d9fe captures the final confirmed state before stopping/restoring. Repeating the hold, saving **45 as draft v3 while approved v2 stayed 30**, then SIGTERM completed independent restored readback successfully (`opencode/pln-browser-recovery.log`).
7. Browser Offline mode deliberately produced `ERR_INTERNET_DISCONNECTED`; the form retained 45, showed an unconfirmed-operation error and kept approved 30 without a success announcement. Expected anonymous/expired-session HTTP 403s are denial evidence, not ignored application faults.

## Actual browser evidence

Chrome DevTools drove the built application, not a mock component page. Initial real UI login used `/recipes`; all accounts/data were disposable synthetic fixtures. On the connected screens the baker/manager flow selected publication v1, entered 20 and the explicit Warsaw deadline, saved via keyboard Enter, approved via Tab/Enter, edited/saved 30 while current remained 20, then explicitly approved 30 and reopened historical 20. Reopening retained publication/item identity and `2026-11-22T05:00:00.000Z`. Later browser work at the same app source also saved a further unapproved successor and verified current did not change.

- **1440×1000 desktop:** separate approved/current and draft regions, publication selector, fields and action controls; quantity 0 and invalid offset focus their inputs. Offset has `aria-invalid=true` and an associated error ID. Offline failure preserves form/current and announces no success.
- **390×844 phone/touch:** actual editor controls fit within the viewport (input bounds x=43..347); pinned history has 20 and no mutating form. No document horizontal overflow.
- **768×1024 tablet/touch:** pinned/current history remains readable. Also exercised **200% CSS zoom**, with reduced motion active and no horizontal overflow; this is not a claim of a native browser-toolbar zoom or physical-device audit.
- Reduced-motion emulation retains all quantities and state meaning. Status is textual, not color-only. Keyboard Tab/Enter saving and approval, input focus and history links were exercised. The mechanical Impeccable detector returned `[]` for the new feature component/CSS.

Local screenshot artifacts (under the approved temporary `opencode` directory):

- `pln-final-desktop.png`, `pln-final-desktop-error.png`
- `pln-final-phone-editor.png`, `pln-final-phone-history.png`
- `pln-final-tablet-history.png`, `pln-final-tablet-200-history.png`

Screenshots were opened/inspected during the run. The layout uses an incumbent internally scrolling page container, so editor/history were scrolled into view for viewport captures; a nominal full-page capture alone did not show the entire form. UI screenshots were taken from application source a11685d, identical to dd5d9fe's application source. They are local evidence for the caller, not remotely published artifacts or CI attachments.

## Completed review and authorized mechanical fixes — 2026-11-28

The caller supplied the completed review at `opencode/pln-review-resume/review.json` under the approved OS-temporary artifact directory. Its reviewed baseline is **39ab3c9a7fd6062e8635e1fb39b1a5c2770b1d11**, plus the three offered unstaged simplifications in `PlanWorkspace.tsx`, `plan.actions.ts` and `service.ts`; all three were preserved. The supplied review reports 12 completed reviewers and four confirmed findings, with no different-provider cross-model review available. This fix pass confirmed the evidence in source and executable regressions; it did not rerun the reviewer panel or claim cross-family independence.

Caller-authorized scope: findings **#1 (100)**, **#2 (100)** and **#3 (75, correctness/frontend-races corroboration)** only. No permission, command contract, dependency or feature expansion was made.

| Finding | Red evidence before its fix | Fix and green evidence |
|---|---|---|
| #1 — approval projection/form baseline | Both deferred first-response and lost-acknowledgement retry cases failed with expected quantity `30`, received `20`, after accepting a newer head. The retry used the exact original approval command. An initial test assertion incorrectly inspected the input's own `disabled` property instead of inherited fieldset disabling; corrected to `:disabled` before recording the behavioral red. | Accepting the approval projection now synchronizes clean items with its head and clears pending save/approval commands. Both cases pass, retain approved 20 beside draft 30 and submit quantity 30 against expected version 2 with a fresh save key. All 10 workspace cases pass. |
| #2 — retained document locks block disposable down | Authenticated Payload creates real revision and approval locks plus an unrelated recipe lock. With `foreign_keys=1`, populated-copy down failed on `DROP TABLE plan_approvals` with `SQLITE_CONSTRAINT_FOREIGNKEY`. After selective lock cleanup, the same test reached the snapshot comparison and failed on actual `no action` versus recorded `cascade`. | Down deletes only lock documents referencing PLN before dropping their targets; unrelated lock document and relation identities/values survive down, confirmed forward migration and another down/up. Snapshot actions now match the unchanged executed `NO ACTION` FKs. FK-enabled round trips, empty `foreign_key_check`, legacy domain comparisons and separate-process restored plan readback pass. |
| #3 — second plan on the root route | After first save at `/production-plans`, clicking “Nowy plan” failed to find “Nowy szkic”; the saved editor remained. | Ordinary same-route clicks explicitly call existing `load()`, clearing head, form and command identities; modifier clicks retain link behavior. The regression creates two separately identified plans without remounting or changing props, each with expected version 0, distinct request/item identities and a fresh publication selection. |

The #2 regression extends the existing real-database recovery test without removing its previous assertions. Existing component/service/action tests and simplifications remain. Context7 guidance was consulted for Next Link click cancellation/state preservation and SQLite DROP/FK behavior; Next 16.4.6 was not indexed, so its current documentation was qualified against the installed implementation.

### Final-tree local chain

Executed under **Node 24.22.3 / npm 11.6.0** in the canonical worktree, branch `feat/approved-production-plans`. Exact source under test: HEAD **39ab3c9a7fd6062e8635e1fb39b1a5c2770b1d11** plus the seven-file unstaged `src/` patch (including offered simplifications). SHA-256 of `git diff -- src`: **8d0b4a05f9afb2d60f6ebb56f94ae42b5800d1df1ae645b67130e906cead7191**. Only the two delivery/evidence Markdown files changed after this chain. No commit, staging, push or PR was performed by this pass.

Raw final-chain transcript: `/var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/pln-review-final-checks.log`. The following commands ran sequentially with failure propagation, and the complete chain exited **0**:

| Command | Final-tree actual result |
|---|---|
| `npm ci` | Passed, no manifest/lockfile changes; 0 vulnerabilities. Existing dependency deprecation warnings remain, not silently treated as fixes. |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | **215 tests / 32 files passed**, no skips |
| `npm run test:integration` | **6 passed, 0 skipped**, including lock-populated PLN down/up and legacy/restore assertions |
| `npm run build` | Passed with an explicit ephemeral synthetic secret and isolated absolute build-only database URI |
| `npm run test:production` | Passed, recipe HTTP regression |
| `npm run test:scenarios:production` | Passed, scenario v1/v2 HTTP regression |
| `npm run test:plans:production` | Passed, authenticated PLN HTTP acceptance/denials and stopped-server separate-process restored readback |
| `npm run security` | Passed, limited secret scan of **502 tracked paths**, audit **0 vulnerabilities** |
| `git diff --check` | Passed |

### Retained PR residuals — deliberately unapplied

- **Finding #5 (75, single testing reviewer):** changed revision/approval-base reuse under an already committed approval request key lacks its negative regression. It is not eligible for automatic application at that LFG confidence anchor. **No #5 tests were added**; existing exact-key replay coverage is retained. This remains required follow-up/explicit caller disposition for KTD4 and U2 scenario 4, not a claim that the missing coverage passed.
- **Report-only soft gap:** mixed public/private history followed by role downgrade lacks the distinguishing test that prevents an older visible approval being resurrected as current. Existing private-only denial tests remain unchanged.
- **Report-only soft gap:** JSON-forged append authority with `overrideAccess: true` lacks a targeted hook-boundary test for each collection; existing `overrideAccess: false` denials do not establish that separate boundary. No demonstrated bypass was reported.

## Remaining owners and omissions

### Publication evidence reconciliation — 2026-11-29

The publication pass confirmed that `eb367ee79c230ee228164d2752e4ffd89890ac8a` plus the remaining `plan.actions.ts`/`service.ts` simplifications has the exact source patch tested by the final chain: SHA-256 of `git diff 39ab3c9a7fd6062e8635e1fb39b1a5c2770b1d11 -- src` is **8d0b4a05f9afb2d60f6ebb56f94ae42b5800d1df1ae645b67130e906cead7191**. No runtime changes follow that tree. The source-plan copy was compared byte-for-byte with the original. The raw `pln-review-final-checks.log` and `pln-review-resume/review.json` were no longer present in the temporary directory at publication. Chain results above and review status **Ready with fixes** therefore rely on the committed receipts and caller handoff, not a fresh reading of those missing artifacts or a repeated test/reviewer run. Findings #1/#2/#3 are committed in `eb367ee`; finding #5 and the two soft gaps remain unapplied.

Final browser evidence was read from `/var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/pln-current-browser-report.md`. Its source hash **dc4d5e44976f726c5c8ee71d57d6c33fab67243a20fc336c8fcecacf2744d6aa** matches `git diff eb367ee -- src` at publication. The built synthetic application passed PLN save/reopen, 20 → draft 30/current 20 → approved 30, pinned history, unknown-history error, same-route new-plan reset, lost-acknowledgement approval retry accepting draft 40/current 30, quantity-validation focus and offline form preservation. Desktop **1440×1000**, phone **390×844** and tablet **768×1024** with reduced motion had no document horizontal overflow. These receipts supersede the older-source limitation for those specific PLN interactions; they do not establish screen-reader, physical-device or native-toolbar-zoom coverage. Screenshot artifacts remain local, not uploaded PR attachments.

The same browser run finished **FAIL** for adjacent scenario recomputation and **SKIP** for the comparison route. It saved a generic week using a yield-1, 1 g publication, then attempted to apply the template's **10000 g** opening-WIP coverage to a batch requiring **20 g**. The evaluator refused the contradiction, but the existing action reported an unconfirmed persistence error without a corrective field. The subsequent `pln-scenario-diagnosis.md` independently reconstructed the exact saved-input fingerprint **4724c5782b2dba92dc96c7b77c5bfa473a85081aa78877ffb17aa3198dec0058** and reproduced the same evaluator/database-service failure on both this tree and base **3641c31**. Changing only coverage to **20 g** produced a persisted run on both. The current built HTTP probe also passed the corrected input and missing-evidence qualification controls. The base comparison used evaluator/service and real isolated databases, not a separate base build/browser. The original browser failure is not retrospectively passed; comparison browser coverage remains skipped. Scenario-template compatibility and field-specific validation remain scenario-owned follow-up, not PLN changes in this publication.

All publication evidence is synthetic. CI execution/required-check activation and actual-data release remain caller/deployment-owned; no actual-data approval is granted.

Implementation, supplied review and authorized local fixes have receipts above. Publication/PR, residual disposition, CI execution/watching and required-check activation remain owned by the invoking LFG workflow. A green local scan does not establish branch protection. The final-chain pass did **not** rerun live browser/viewport QA; the subsequent browser run is qualified separately above. Screen-reader and physical-device audits, native browser-toolbar zoom, actual bakery adoption/time savings and deployment-owner P0/privacy/retention/backup-frequency approval were not performed or fabricated. No event recorder, solver, MRP export, purchasing, shift publication or legal/food-safety compliance is claimed. Destructive down remains disposable-copy-only; verified stopped-writer backup restoration remains preferred operational recovery.

The selected task's [delivery section](../projects/production-planning.md#task-pln-001) is the only mutable task-state record. [Architecture/recovery](../architecture/production-plans.md) records the actor, data, trust and operating boundaries for review.

## ASS-006 — distinguishing PLN regression evidence — 2026-11-30

This bounded [assurance increment](../plans/2026-11-29-1945-test-pln-assurance-evidence-plan.md) follows up the three previously retained gaps. It changes only tests, the existing HTTP harness and evidence. Production code, access rules, schemas, migrations and dependencies are unchanged. Earlier failures, omissions and the historical unapplied disposition above remain historical facts, not retroactively passed checks.

### Source and executed results

Base: merged PR [#56](https://github.com/slawinski/5ciastek/pull/56), squash SHA **0c26e7fc400d82f7e02fbe07b1d0d92d778683e0**. Rechecked through GitHub on 2026-11-30: merged **2026-11-29T18:43:02Z**, with successful [Verify/verify](https://github.com/slawinski/5ciastek/actions/runs/46296526702/job/141451659882) on PR head `67f75e6cfb28e2136032b5105b80c5a3c1ba0a63`. A successful check and a merge do not prove required-check enforcement or a GitHub approving review.

This increment's fresh local checks ran on branch `test/pln-assurance-evidence`, HEAD **378786c** plus the U3 integration-test patch. Exact Git blob identities under test: integration test **bb92e8d3726d9a5d15dde6dfd959a00c907a64fc**; production smoke **4d090145b2e11a0196cfa99379f26bf142e19c8a**. Only documentation changes follow these checks. Environment: macOS, Node **24.22.3**, npm **11.6.0**, installed stack from the unchanged lockfile. Commands executed directly in-session with exit status 0; no older or missing temporary transcript is substituted for this run.

| Command | Executed result |
|---|---|
| `npm ci` | Passed; unchanged manifest/lockfile; existing dependency-deprecation warnings; audit 0 |
| `npm run lint`; `npm run typecheck` | Passed |
| `npm test` | **215 passed / 32 files**, no skips; no new unit-test count claimed for integration additions |
| `npm run test:integration` | **6 passed, 0 skipped**; includes U1–U3 in the existing PLN test plus migration/restore and adjacent suites |
| `npm run build` | Passed with ephemeral synthetic secret and explicit absolute build-only database URI |
| `npm run test:plans:production` | Passed; extended cookie-action/REST cases plus stopped-server separate-process restored readback |
| `npm run test:production`; `npm run test:scenarios:production` | Both passed; the separate historical scenario-template browser failure remains qualified above |
| `npm run security` | Limited secret-pattern scan passed for 504 tracked paths; audit **0 vulnerabilities** |

All data, actors, passwords and databases are disposable synthetic fixtures; HTTP runs remain loopback-only. The test harness cleans its owned temporary databases. No operational dataset or account was used.

### Distinguishing assertions and original-gap disposition

| Unit / former gap | New executed proof |
|---|---|
| U1 / finding #5 | A committed approval key with only `revisionId` changed to a real successor, then with only `expectedApprovalId` changed to a real receipt, gives the fingerprint-specific **409** in the database suite and serialized **conflict** through cookie actions. Exact raw revision/relationship/receipt rows and current approval remain unchanged. Identical replay succeeds; replay after successor approval returns the original historical receipt without restoring it as current. |
| U2 / mixed-visibility history | One administrator-owner approves public v1, then mixed public/private v2, with a separate public control plan. After downgrade and fresh actor/session, service/action detail denies the mixed plan, list omits it, and both collections' list/filtered/direct-ID reads at depth **0 and 5** hide both revisions and receipts. Distinctive stored-body markers do not leak. Real populated approval-to-revision objects are asserted before downgrade; the same downgraded actor still reads its public control, including populated history. An independent administrator retains the exact original mixed history/current v2 and independent raw rows remain unchanged. |
| U3 / forged hook authority | For **each** collection, valid-looking new records, administrator identity and a real active transaction are supplied to Local API with **`overrideAccess: true`**. JSON `planAppend: true` and the matching symbol-description string are each refused by the immutable-history hook's exact **403** error. Exact independent revision/relationship/receipt rows and current approval are unchanged after every attempt. Legitimate service approval and successor save succeed afterward, confirming transaction cleanup and the positive path. |

These are characterization additions to existing behavior, not a runtime fix or a claim of a new red-to-green product change. No assertion was weakened to accommodate a failure. U1/U2 had already been committed as `7da27b4` / `378786c` when the interrupted implementation was resumed; the host then inspected them, completed U3 and freshly ran the entire chain above.

The three previously retained gaps now have executed local evidence. Review and CI for this follow-up remain separate delivery gates until their own verified receipts exist. No repeated visual/browser-design audit was run because no UI or runtime source changed; real built-server actions/REST and restored readback were rerun. This does not erase the earlier comparison-route browser skip, establish branch protection, complete global ASS-006, or approve actual-data use.

### Follow-up review receipt

Focused correctness/requirements review and a separate local adversarial review completed on **87cc103**, 2026-11-30, with **no actionable findings**. The scope helper counted 74 executable non-test changed lines in the HTTP harness, no runtime source or migrations. Review checked guard fidelity, distinguishing positive/negative fixtures, exact unchanged-state assertions, R1–R5/U1–U4 coverage and the root instruction-file standards fallback. No different-provider CLI was installed; same-family review is not cross-model independence. No full specialist roster or validator batch was run on this focused path. Local receipt: `opencode/ass-focused-review/review.json`. CI for the new PR is not inferred from PR #56's earlier result.

Browser-scope result for this test/evidence-only diff: **0 changed rendered routes**. Repeat visual checks of `/production-plans`, its detail/history route and `/recipes` were **Skip — no changed UI/runtime files; the plan requires real HTTP checks instead**. Cookie actions, REST depth 0/5 and separate-process restore passed in the freshly executed production smoke. This is not reported as a new browser-UI pass.
