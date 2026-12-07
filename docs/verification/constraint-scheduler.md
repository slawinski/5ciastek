# Synthetic constraint scheduler — local verification

Verified **2026-12-07**, macOS, Node **24.22.3** (`.node-version`), npm **11.6.0**. Tested `feat/constraint-scheduler` at HEAD **`0fdebff6b0e48e0cfa2d9b654de35b765d225e50`** with the uncommitted U3 runner, report and tests; that SHA alone contains U1/U2, not U3. Scope: the offline portion of [TASK-OPT-001](../projects/optimization.md#task-opt-001), [OPT-AC-001–005](../specs/optimization.md#opt-ac-001), under the [scheduler plan](../plans/2026-12-07-1322-feat-synthetic-constraint-scheduler-plan.md).

## Run and interpret a receipt

```sh
npm run --silent demo:constraint-scheduler -- basic
npm run --silent demo:constraint-scheduler -- impossible-cutoff
```

The runner accepts exactly one bundled case ID. Valid domain outcomes emit one versioned JSON receipt with Polish status and qualification text and exit 0, including `infeasible`, `unresolved`, and `not_evaluated`. Bad invocation exits 2 with usage on stderr and no report. A bundled validation diagnostic (`invalid`) or independent-checker disagreement (`engine_error`) is a failure (exit 1), without a proposal or proof.

- G1: hard deadlines are mandatory. Objective v1 minimizes total positive soft tardiness at the declared completion milestones, then assigned person-minutes in declared eligible extra intervals. No inferred extra work or third objective. G2: dependency-free exact search over a minute grid, with an independent witness check. Limits: **100,000 nodes or 2,000 ms**, whichever comes first; observed search time is not a completion promise or end-to-end CLI latency.
- The model is bounded to one oven, one cold resource, up to two synthetic workers, two products, at most 12 expanded operations including setups, and 2,160 elapsed minutes. The fixtures run from **2026-12-07 00:00 to 2026-12-08 12:00**, `Europe/Warsaw`, `+01:00`. Intervals are half-open; receipt times pair elapsed minutes with UTC instants and local display. Proof does not cover alternate batch partitions.
- `status` and `proof` qualify the search; `coverage` separately lists missing constraints and their sources. `complete` means no missing evidence in the declared fixture coverage, not that an interrupted search proved anything. `known_subset` excludes the listed constraints even if search exhausts that model. `not_checked` carries no feasibility claim. An infeasible receipt attributes only independently established conflicts; failure along a branch is not reported as the cause of infeasibility.
- `inputId` hashes the compiled projection and missing constraints, or the available pins/context and gaps when a model cannot be compiled. `resultId` identifies the outcome content (including stop reason), independently of wall-clock and node telemetry. Neither ID is a persisted run. `basic` replay matched both IDs with different measured wall time; `revised` differed on both with the same objective v1. The CLI has no input file, URL, credentials or application write path.

## Executed package-runner results

All ten cases were run through the command above on the pinned runtime. Every row exited 0; `—` means **no search ran**, not zero nodes. Search timings below are rounded observations from that run.

| Case | Status / coverage | Stop | Nodes / ms | Evidence |
|---|---|---|---:|---|
| `basic` | `proven_optimum` / `known_subset` | `exhausted` | 152 / 1.26 | Score (0, 0); `bread-bake` wait window omitted, `synthetic-process` v1 |
| `revised` | `proven_optimum` / `complete` | `exhausted` | 313 / 1.57 | PLN 102 v2 / WRK 202 v2, supplied wait window, score (0, 0) |
| `impossible-cutoff` | `infeasible` / `complete` | `exhausted` | 146 / 0.76 | `rolls-bake/1` earliest end 07:01 vs hard 07:00 from `synthetic-plan/101` v1 |
| `missing-capacity` | `not_evaluated` / `not_checked` | — | — | Missing `oven` capacity blocks model construction |
| `missing-transition` | `not_evaluated` / `not_checked` | — | — | Missing `oven` 240→180°C transition blocks model construction |
| `fixed-overlap` | `infeasible` / `complete` | `exhausted` | 146 / 2.19 | 06:00–06:20 shaping overlap; only `baker-a` qualified and available |
| `unqualified-overlap` | `infeasible` / `complete` | `exhausted` | 151 / 34.67 | Second worker without the skill does not resolve that overlap |
| `qualified-overlap` | `proven_optimum` / `complete` | `exhausted` | 313 / 1.62 | Two qualified workers cover both shaping operations; score (0, 0) |
| `wait-window` | `infeasible` / `complete` | `exhausted` | 297 / 0.88 | `rolls-bake/1` waits 45 min versus the sourced 30 min limit |
| `extra-block` | `proven_optimum` / `complete` | `exhausted` | 156 / 14.82 | Score (60 min soft tardiness, 30 extra person-minutes) |

`basic` pinned PLN **101 v1**, WRK **201 v1**, recipes **301 / `bread:1`** and **302 / `rolls:1`**, `synthetic-process` v1 and `synthetic-rest-and-extra` v1. Its receipt reserved two 12-piece bread loads at 240°C against the 20-piece capacity and 15 minutes on the oven at 06:40–06:55 before the 180°C roll load. It reserved one cold slot continuously from 20:00 to next-day 06:00 with no passive labor; folding was staffed for 5 minutes, with 50 person-minutes total. Replay kept the same input and result (IDs beginning `68a1c545` and `88e7c41a`); `revised` returned IDs beginning `705861d2` and `015c1626`.

An absent argument, a bad ID, a path, a URL, and extra arguments each exited 2 with empty stdout. No genuine budget stop occurred in the CLI runs. The forced stops in the tests qualify result semantics, not performance.

## Executed checks and unverified gates

| Check | Result |
|---|---|
| `npm run test` | **672 passed / 96 files** on a standalone rerun. The first run alongside lint, types and CLI had a DEM focus assertion failure and a B2B 5 s timeout; both passed on rerun without edits. |
| `npm run test -- src/features/optimization src/tests/constraint-scheduler-cli.test.ts` | **42 passed / 4 files**. Unchanged model and solver suites cover the separate exhaustive oracle, deterministic stops and independent checking; 13 new tests cover report mapping and actual entry point. Before implementation, the focused run failed on the missing report module and missing CLI entry point. |
| `npm run lint`, `npm run typecheck` | Both passed. |
| `npm run --silent demo:constraint-scheduler -- <case>` | Executed results above, including the repeat and invalid invocations. |

No shared PRC helpers changed; existing PRC tests ran with the full suite. Not run: connected PLN/WRK service/authorization checks, database integration or before/after DB comparison, browser, production build, or release verification. The CLI exercises bundled projections, not connected integration, and its reservations are proposals, not observed occupancy. Connected demonstration, qualified real-day evidence and applicable [ASS-006](../projects/engineering-assurance.md#task-ass-006) / [release approval](../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania) remain open.
