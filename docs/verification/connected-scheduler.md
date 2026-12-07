# Connected synthetic scheduler evidence

Executed 2026-12-07 on `feat/connected-scheduler-demo`, baseline `4c06e04` plus the local U1–U3 changes from the [connected plan](../plans/2026-12-07-1747-feat-connected-scheduler-demo-plan.md). Node `24.22.3`, Payload and its SQLite adapter `3.94.2`, existing lockfile and installed dependencies. [TASK-OPT-001](../projects/optimization.md#task-opt-001) owns delivery state.

## Existing offline proof

`npm run --silent demo:constraint-scheduler -- basic` still returned `proven_optimum`, `exhausted`, `known_subset`, with the offline qualification and no `connected` metadata. The [offline evidence](constraint-scheduler.md) remains separate. Unit tests cover search limits, witness checking and blocked model construction; the connected CLI reuses that compiler, solver and checker without changing their bounds or objective.

## New connected proof

Run `npm run --silent demo:connected-scheduler -- evidence` to get a versioned JSON receipt. `baseline`, `plan-v2`, `workforce-v2` and `both-v2` are the individual bundled selections. No path, URL, raw ID, credentials or import is accepted. Each invocation migrates its own private, disposable SQLite file. `evidence` runs all four proof rows below on the **same** file (including the replay), then runs the denial cases.

In this execution the parent keys were `synthetic-plan` and `synthetic-workforce`. Both had revision IDs `1` and `2` at versions 1 and 2, respectively. All four runs used bread publication `(1, 1:1)`, rolls `(2, 2:1)` and `synthetic-process@1`. Labor assumptions were `connected-synthetic-rest-and-extra@1` for WRK v1 and `@2` for WRK v2; v2 adds no inferred extra or rest intervals for `baker-b`. PLN approval `1` and WRK publication `1` stayed current for revision `1` in the evidence run. An explicit v2 selection was labeled `draft_variant`, not current. `both-v2` independently returned both draft labels.

| Case | PLN / WRK | Rolls due in Warsaw (UTC on Dec 8) | Rolls completion in Warsaw | Shaping worker | Tardiness / extra person-minutes | Input ID | Nodes |
|---|---|---|---|---|---|---|---:|
| Baseline | 1 / 1 | 07:00 (06:00Z) | 07:00 | `baker-a` | 0 / 0 | `8c6f8e78d42d49f4d324637f8acacfef689e0759051813fbaeae908f3029d994` | 152 |
| Changed PLN | 2 / 1 | 06:55 (05:55Z) | 07:00 | `baker-a` | 5 / 0 | `9da91994d59a2dc7437f611b6e0fcab37c637691dbf9b41fb69954dd2ee4bd3d` | 152 |
| Changed WRK | 1 / 2 | 07:00 (06:00Z) | 07:00 | `baker-b` | 0 / 0 | `45fd6bdd945091e64abed03c5fc4a19e3827f6486f84a45e9fb6caf8ae91dfaa` | 159 |
| Replay | 1 / 1 | 07:00 (06:00Z) | 07:00 | `baker-a` | 0 / 0 | Same as baseline | 152 |

Every row returned objective v1, `proven_optimum`, proof `optimality`, stop `exhausted`, and coverage `known_subset`. The bread-bake wait window remained missing. The SQLite integration checked the actual saved deadline instant and paid 06:20–06:40 break against the changed score and labor witness. It also checked two 12-piece bread loads, the 15-minute setup, the continuous 20:00–06:00 cold reservation without passive labor, and separately staffed folding. A saved schedule with unknown skill and availability stayed distinct from known absence and yielded `not_evaluated` without a proposal. After superseding PLN approval and cancelling WRK publication in setup, v1/v1 still compiled to the same input ID; the selected revisions were labeled historical and the cancelled workforce had no official revision.

The CLI returned no report for anonymous or owning-baker sessions. The integration used a positive control for the baker's PLN access and confirmed the independent WRK denial. A separate downgraded owner could read a public control plan but could not read either another owner's plan or the public v1 of their own mixed-visibility history. Both those PLN reads failed before WRK. Invalid sessions and mismatched parent, ID, version and publication pins also returned sanitized failures. A focused spy confirmed failures do not call the solver. No authorized read depended on a different actor or a fixture source body.

An independent SQLite connection compared ordered full rows for `publications`, `plan_revisions`, `plan_revisions_rels`, `plan_approvals`, `workforce_plan_versions` and `workforce_publications` before and after the solves and denials. Rows were unchanged. Account creation, login, fixture writes and lifecycle test setup are outside that comparison; there is no proposal store. CLI tests checked the ambient sentinel database byte-for-byte, rejected external selections before setup, checked mismatch against a pre-existing SQLite file at the cached effective adapter path, and verified cleanup after success and an execution failure.

### Executed checks

| Command | Observed outcome |
|---|---|
| `NODE_ENV=test node --import tsx --test src/tests/connected-scheduler.integration.test.ts` | 2 passed |
| `npm run --silent demo:connected-scheduler -- evidence` | Four checked receipts, two no-report denials, unchanged business rows |
| `npm run --silent demo:connected-scheduler -- both-v2` | Exact v2/v2 pins, both draft labels and five tardiness minutes |
| `npm run --silent demo:constraint-scheduler -- basic` | Offline CLI preserved |
| `npm run test:integration` | 45 passed, including PLN and WRK suites |
| `npm run test` | 673 passed across 96 files on the final rerun. Earlier runs saw two unrelated B2B/FlowMap UI timeouts during concurrent verification and one demand-history focus assertion failure; the affected tests passed on rerun without edits. |
| `npm run typecheck`; `npm run lint` | Both passed |

## Untested release concerns

This verifies the local synthetic CLI, not a built HTTP route or browser flow. It does not test actual accounts, operational production, concurrent source writers, restore certification, or CI/branch protection. The immutable pins were read independently on a target with no competing source writer; this does not establish a cross-service atomic view of current pointers. A checked proposal is not an approval, attendance record, observed resource occupancy, or proof of a real day's feasibility. No payroll, legal, food-safety, event-policy or actual-data release decision was made.
