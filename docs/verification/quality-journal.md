# Synthetic device journal — local verification

Executed 2026-12-07 on macOS, Node `24.22.3`, branch `feat/quality-device-journal` at `7343f0b` with the existing unstaged U3 and the U4 changes. Scope: the synthetic portion of [TASK-QLT-001](../projects/quality-monitoring.md#task-qlt-001), not the full task.

## Executed checks

| Check | Result and scope |
|---|---|
| `npm test` | 630 passed in 92 files. QLT projection/UI tests exercise synthetic provenance, distinct faults and historical-only readings, duplicate/correction, batch linkage and gaps, and an unconfirmed UI save without optimistic success. These are automated tests, not browser observations. |
| `npm run test:integration` | 43 passed. QLT tests cover role and target denial, four maintenance types, separate acknowledgment/action, concurrent admission, rollback before commit, and exact receipt reconciliation after an injected lost response. The recipe rollback test now removes the additive QLT table before asserting complete teardown. |
| `npm run lint`, `npm run typecheck`, `npm run security` | Passed. `npm audit` reported zero vulnerabilities; the repository scan covered tracked paths only. |
| `npm run build` → `npm run test:quality-journal:production` | Passed on an owned SQLite target and loopback Next server. CI now names this smoke after the build; the workflow was not run remotely. |

The built smoke rejected a valid operator cookie when the sandbox was unbound, and rejected anonymous and ungranted sessions when bound (page and read/write actions). The viewer saw the same evidence without write controls and could not write; the operator wrote via the cookie-authenticated action. Direct collection list, item read, create, update and delete returned HTTP 403 for both granted roles and left rows unchanged. `/recipes` still served its catalog shell in both launches. This is the authorization and exact-retry portion of [QLT-AC-006](../specs/quality-monitoring.md#qlt-ac-006), not approval authority.

At the connection fault, the current status stayed unverified after acknowledgment and a separate corrective action with explicitly missing evidence. The original readings were unchanged; a fresh server process read the same two journal entries on the same target, and exact command replay returned the original receipt without an extra row. This covers the connection case of [QLT-AC-002](../specs/quality-monitoring.md#qlt-ac-002) and the acknowledgment/action separation of [QLT-AC-003](../specs/quality-monitoring.md#qlt-ac-003). The projection tests supply the synthetic reading/procedure and batch-only portions of [QLT-AC-001](../specs/quality-monitoring.md#qlt-ac-001) and [QLT-AC-004](../specs/quality-monitoring.md#qlt-ac-004).

The smoke first migrated to the pre-QLT schema, seeded three fictional accounts, then applied the pending QLT migration. Existing schema definitions and the populated user rows were identical before and after the upgrade, the new journal was empty, and SQLite reported no foreign-key violations. No live source or real profile was used.

## Reproduce and hand off to a browser

Use the repository Node pin and an explicit, separate disposable `DATABASE_URI` and temporary `PAYLOAD_SECRET` for `npm run build`, as in [CI](../../.github/workflows/verify.yml). Scope those variables to the build command; the smoke refuses caller-supplied database targets, grants or fixture passwords. After the build:

```sh
npm run test:quality-journal:production
# Local review only; runs the smoke, then holds a freshly seeded journal.
QUALITY_JOURNAL_BROWSER=1 npm run test:quality-journal:production
```

The harness owns `127.0.0.1:3190` and creates `smoke.db` in a mode-0700 `5ciastek-quality-journal-*` directory under the real OS temp path. It confirms the exact canonical file URI and sets the operator/viewer grants from returned numeric account IDs. The first user is seeded as the viewer because the application promotes its first user to administrator; seeding the operator first reproduced the prior setup symptom (successful login but journal denial). The application sandbox guard did not change. On macOS, use the canonical `/private/var/...` spelling returned by `realpath`, not a `/var/...` alias.

The browser hold prints `BROWSER_READY` with the URL, owner PID and mode-0600 credential file path, not credential contents. Open `/recipes` on the same loopback origin, use the synthetic operator or viewer credentials privately, then open `/quality-journal`. Use distinct browser sessions for the two actors. When finished, interrupt the foreground command or send `SIGTERM` to the reported owner PID; it stops its own child and removes its disposable targets and credential file. Do not copy credentials or cookies into logs, screenshots or shared artifacts.

## Browser observations

Chrome DevTools passed `/quality-journal` on the owned built server. The first reading showed `P1 / SKU A`; submitting the unknown-batch step with Tab and Enter moved focus to the read status and showed `Brak identyfikowalności`. On the repair step, the browser discarded the first save response after the server answered. Focus moved to the unconfirmed message without a success claim. Tab and Enter retried the same serialized command. Guarded readback showed exactly one repair with `Brak dowodu` and moved focus to the confirmed status. A separate viewer session at the same URL showed the repair and evidence gap without write controls.

The demo label stayed present and no horizontal document overflow was measured at 1440×1000 desktop, 390×844 phone, or 768×1024 tablet at 200% CSS zoom with reduced motion. The journal page produced no operator console warnings or errors. `/recipes` served the anonymous login shell; its expected unauthenticated catalog request returned 403. The browser test checked these keyboard flows, not a complete accessibility audit.

**Not release evidence.** This does not qualify hardware, live thresholds/sources, outage or fallback field trials, calibration, an actual procedure, actual-data release, or a food-safety decision. [TASK-QLT-002](../projects/quality-monitoring.md#task-qlt-002) and [TASK-ASS-008](../projects/engineering-assurance.md#task-ass-008) remain outside this receipt.
