# Production plans — local implementation evidence

Date: **2026-11-27**. Scope: TASK-PLN-001, PLN-AC-001–003/006–007 (R1–R8). Synthetic data only. No claim for PLN-AC-004/005, business savings, actual-data release, CI enforcement or independent code review.

## Version, environment and isolation

- Deliberate base: fetched `origin/main`, **3641c31b5cc3f3c70396052c82fa524eeeab7bc8**. Its tracked tree matched the research checkout; no research-branch-only MVP-2 commits were included.
- Canonical implementation checkout: `.worktrees/approved-production-plans`, branch `feat/approved-production-plans`. The original research branch, offered plan and unrelated `docs/ideation/` remain outside this implementation checkout. The original checkout's `.gitignore` addition ignores worktrees; it is not part of the implementation commits.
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

## Remaining owners and omissions

Implementation/local verification is complete. Independent simplification/review, publication/PR, CI execution/watching and any required-check activation belong to the LFG caller and were **not run** here. A green local scan does not establish branch protection. Screen-reader and physical-device audits, native browser-toolbar zoom, actual bakery adoption/time savings and deployment-owner P0/privacy/retention/backup-frequency approval were not performed or fabricated. No event recorder, solver, MRP export, purchasing, shift publication or legal/food-safety compliance is claimed.

The selected task's [delivery section](../projects/production-planning.md#task-pln-001) is the only mutable task-state record. [Architecture/recovery](../architecture/production-plans.md) records the actor, data, trust and operating boundaries for review.
