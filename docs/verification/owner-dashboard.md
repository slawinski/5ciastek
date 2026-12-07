# Synthetic owner dashboard — verification

Scope: [TASK-AST-001](../projects/owner-assistant.md#task-ast-001), [owner dashboard plan U3](../plans/2026-12-07-1335-feat-synthetic-owner-dashboard-plan.md#u3-render-the-polish-read-only-dashboard-and-prove-the-route). Local execution on 2026-12-07 with Node v24.22.3 against baseline `9b71ceb2721146d66c259b0f626b7cdbdffd5d88` plus the uncommitted U3 changes. The baseline SHA alone does not include the dashboard UI or smoke.

## Executed locally

| Check | Result |
|---|---|
| `npm test` | 89 suites, 612 tests passed. Includes six rendering cases, shell navigation, and the unchanged source qualification and scoped loader tests. |
| `npm run lint`, `npm run typecheck` | Passed. |
| `npm run build` | Passed with a random disposable secret and a temporary SQLite target; `/owner-dashboard` built as an on-demand page. |
| `npm run test:owner-dashboard:production` | Passed after the build on owned loopback port 3191. The smoke migrated and seeded its own disposable SQLite database, then checked HTML, navigation Flight and prefetch response bodies. |

- **AE1 / AST-AC-001; AST-REQ-001 and AST-REQ-004:** On June 20 the full synthetic owner saw 100 units sold, 1,000 PLN, 10 discarded units, 60 min stockout and 12 person-hours. The view showed the absent margin and observed oven reading as gaps, not zeros. June 21's confirmed zero had a citation; June 22 was empty, and impossible or repeated dates were invalid. The rendering suite checked the distinction between an isolated source failure and zero or missing data; the built smoke did not inject a source failure.
- **AE2 / AST-AC-004; AST-REQ-004:** Sales coverage ends at noon Warsaw time, the cost context ends June 19, and 75% appears only in the planned slot. Six links in the full HTML resolve to authorized same-page evidence targets. Evidence includes source/revision, period, timezone, cutoff, coverage, basis and limits.
- **AE3 / AST-AC-005, dashboard read-filtering only; AST-REQ-005:** Anonymous, invalid-cookie, baker and unmapped-administrator reads denied. A restricted owner retained sales/stockout access without restricted figures, cutoffs, report identifiers or anchor targets, including on the same URL immediately after the full owner and with extra scope/source parameters. The built smoke checked response bodies (including embedded HTML data), Flight and prefetch isolation, absence of fixture identifiers from static assets, denial after logout with the previous cookie, and denial with missing grants or mismatched target confirmation. A fragment is local to the browser: the denied target and link were absent from the returned document. There is no AST action or REST route; database and journal fingerprints were unchanged across dashboard read checks.

## Local browser handoff

Use the already verified production build. With Node 24 on `PATH` and no `DATABASE_URI`, `CONFIRM_DATABASE_URI` or `OWNER_DASHBOARD_GRANTS` in the smoke process environment, run:

```sh
OWNER_DASHBOARD_BROWSER=1 npm run test:owner-dashboard:production
```

After the smoke passes, `BROWSER_READY` prints the loopback dashboard URL, `ownerPid` and the path of a mode-`0600` credentials JSON file in the owned temporary directory. Log in at `/recipes` on the same origin with the synthetic account for the desired role, then use **Panel właściciela** from the app menu. Do not copy credential contents into transcripts or evidence. End the foreground run with Ctrl-C or send `SIGTERM` to `ownerPid`; the owner stops its child and deletes the database and credentials. If the port is occupied, the smoke fails rather than attaching to the existing listener.

Built Chromium verified opening an authorized evidence anchor with Enter, then switching from a full to a restricted session on the same URL. No document overflow was measured at desktop 1440×1000, phone 390×844, or tablet 768×1024 at 200% CSS zoom with reduced motion. Date validation and revoked-session denial were verified by the HTTP smoke; a full contrast and keyboard traversal audit was not performed.

## Limits

Independent static review found no blocker. Remaining maintenance notes: the neutral empty-state check relies on the shared missing value, fixture reading keys are open-ended, and the sandbox guard is shared by convention with the seeder. The disjoint synthetic scope and injected source failures were tested locally, not through built HTTP. Hosted CI is tracked on the PR. Synthetic receipts do not prove actual production observations or release approval. The repository owner retains the [ASS-002/005 and applicable P0/P1/P2 gates](../engineering-assurance.md#poziomy-wdrożenia) for actual use.
