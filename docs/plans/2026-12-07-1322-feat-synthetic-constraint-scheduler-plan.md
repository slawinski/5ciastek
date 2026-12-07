---
title: Synthetic Constraint Scheduler - Plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Synthetic Constraint Scheduler - Plan

## Goal Capsule

- **Objective:** A planner can tell whether a synthetic bread-and-sweet-roll production day can be scheduled with the supplied people and equipment, and see what the result does not establish.
- **Means:** A bounded exact search over pinned synthetic inputs (KTD1–KTD5).
- **Authority:** [TASK-OPT-001](../projects/optimization.md#task-opt-001) owns delivery state; [OPT](../specs/optimization.md) and [PRC](../specs/process-execution.md) own behavior. This plan targets `feat/constraint-scheduler` at `46b0426` and does not change those sources.
- **Stop:** G1 and G2 are settled for the offline fixture slice only. Do not connect accounts or ingest actual data. The caller owns authorization to execute and any connected or release decision.

---

## Product Contract

### Summary

Build an offline executable for a small, versioned set of synthetic production-day cases, with one oven, one or two workers, and a cold reservation through the night. Return a proposal or a qualified explanation, not a feasibility claim based on aggregate hours or a fixed dispatch order.

### Problem Frame

PLN approval freezes intent, and WRK records planned staffing. Neither establishes that the required operations, skills, oven loads, and technology windows fit at the same time. The existing PRC evaluator places operations in priority order and takes the first fitting start; a failure on that path is not a proof about other schedules.

### Requirements

**Sources and scope**

- R1. Select manual synthetic PLN quantities/deadlines and WRK availability/skills by pinned version, with pinned recipe publications and sourced operation/resource assumptions. No DEM, B2B, WRK recommender, FER prediction, or EVT prerequisite. [OPT-REQ-001 / OPT-AC-001](../specs/optimization.md#opt-ac-001).

**Constraint behavior**

- R2. Respect predecessors, scoped technology windows, and simultaneous qualified staffing after declared breaks and applicable rest. [OPT-REQ-002 / OPT-AC-002](../specs/optimization.md#opt-ac-002), [PRC-REQ-001–003](../specs/process-execution.md#prc-req-001).
- R3. Conserve piece counts across oven loads, enforce unit-qualified capacity and availability, and reserve the supplied temperature transition and cleaning/setup time. [OPT-REQ-003 / OPT-AC-003](../specs/optimization.md#opt-ac-003).
- R4. Carry overnight passive elapsed time and cold occupancy across shifts. Charge person-minutes only for assigned labor segments. [OPT-REQ-004 / OPT-AC-004](../specs/optimization.md#opt-ac-004).

**Result and evidence**

- R5. Evaluate an explicit objective with a real constraint solver, never an LLM. Distinguish a checked feasible incumbent, proven infeasibility, unresolved search, and proven optimum. [OPT-REQ-005 / OPT-AC-005](../specs/optimization.md#opt-ac-005).
- R6. Report a versioned proposal with planned times, assignments and reservations, or conflicts with operation, person/skill or resource, interval, violated rule and source where established. Report missing evidence separately; never treat it as zero, unlimited, or a successful check.

### Scope Boundaries

- Fixture proof is not connected PLN/WRK demonstration evidence. No new app route, general file import, persistence, release configuration, writable adapter, plan approval, WRK publication, or recorded attendance/occupancy. A bundled fixture selector avoids an actual-data ingress path. Revisit only when a connected slice is authorized.
- No Gantt/edit/accept (OPT-002), utilization/plan–actual (OPT-003), or variant comparison (OPT-004). No changes to the task tracker or source contracts are implied by this plan.

---

## Planning Contract

### Deferred Gates

- **Connected demonstration:** Requires actor-authorized reads of exact PLN and WRK snapshots on a disposable synthetic target. KTD4 identifies the read boundaries; fixture projections do not exercise them.
- **Operational feasibility and release:** Require qualified real-day evidence and applicable [TASK-ASS-006](../projects/engineering-assurance.md#task-ass-006) and [assurance approval](../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania). Neither later gate blocks the offline slice.

### Baseline Evidence

From `bc44535` to `46b0426`, the dashboard and device-journal changes added their own runner entries and verification surfaces. The OPT/PRC contracts, `OPT-SOLVE`, assurance sources, PLN/WRK/PRC feature code and runtime pin were unchanged. The manifest still has the existing `tsx` script and Vitest patterns. No baseline change conflicts with G1 or G2. [OPT-SOLVE](../decisions.md#request-classification) delegates these choices to the scoped plan; the fixture profile does not select a general OPT policy.

### Key Technical Decisions

- KTD1. **Keep the executable at the fixture boundary.** Use an existing TypeScript runner pattern from `package.json`, with a local script selecting only bundled case IDs and emitting a versioned report. The report carries case/schema, source IDs/versions, model/objective version, search bounds, stop reason and result identity. A changed input is a new proposal, never a rewrite of the old one. No app, network, or DB is required.
- KTD2. **Compile PRC semantics, not evaluator results.** `src/features/process-execution/schema.ts` and `evaluate.ts` supply precedent for segments, precedence, typed quantities, reservations and missing inputs. The evaluator's greedy ordering cannot be reused as a proof checker or solver. Reuse shared quantity/time helpers where they express the same rules; place any new reusable PRC invariant under PRC and keep search and objective under OPT. Check a witness directly against the compiled constraints without re-running greedy placement.
- KTD3. **G2 — Use bounded, in-repo, dependency-free exact search.** (session-settled: user-approved — chosen over external CP-SAT, greedy placement, and unchecked or unbounded proof: the declared finite model needs no new runtime, and a first-fit result or interrupted search cannot establish a proof.) Keep the engine behind the internal model boundary and use an independent witness validator before accepting a candidate. The model is one 36-hour horizon on whole elapsed minutes, two products, at most 12 expanded operations including setup, one oven, one cold resource, and up to two workers. Pin batch partitions per case; proof does not cover alternate partitions. Reject unsupported size, precision or units rather than rounding or claiming infeasibility. Stop search at **100,000 nodes or 2 seconds, whichever comes first**. These are limits, not performance or proof-completion promises. Governs implementation of R2–R6.
- KTD4. **Pin PLN and WRK at read-only contact points.** `src/features/production-plans/service.ts` returns revision history and separate approval receipts via `readPlan`; `snapshot.ts` freezes publication ID/version, item identity, quantity and deadline instant, not an operation graph. `src/features/workforce/service.ts` returns head, official and explicitly selected revision separately via `readWorkforce`; `schema.ts`, `snapshot.ts`, `time.ts` and `intervals.ts` distinguish skill state and availability and resolve shifts and breaks. Supply referenced PRC and rest inputs separately. For fixture proof, exercise typed snapshot projections without service calls or logins. Any later connected adapter must use existing actor-authorized reads, pin IDs under the correct parent key, preserve draft/approved or published/selected provenance, respect source-access checks and never substitute latest or a cancelled publication as current. Do not copy names, author IDs, or payroll/attendance fields into the report.
- KTD5. **G1 — Use the declared fixture deadlines and a two-tier objective.** (session-settled: user-approved — chosen over inferred extra blocks or a general deadline, rest or overtime policy: only declared fixture inputs support these scheduling claims.) Every deadline tagged hard is mandatory. For a soft due time, count positive lateness once at the fixture-declared completion milestone. Minimize total soft tardiness first, then assigned person-minutes in explicitly eligible extra intervals, with unit weights within each tier. Count only the overlap of assigned labor with those intervals. Supplied applicable rest and breaks still exclude labor; no extra interval is inferred. Stable ID/time ordering is a search tie-break, not another objective. Idle time and utilization are outside this objective. Governs implementation of R2, R4, R5.

### High-Level Technical Design

```mermaid
flowchart TB
  PLN[Selected synthetic PLN revision and recipe publications] --> I[Fixture projection and validation]
  WRK[Selected synthetic WRK revision] --> I
  PRC[Sourced PRC graph and resource limits] --> I
  I --> M[Bounded minute-domain constraint model]
  M --> S[Constraint search]
  S --> V[Independent witness and score check]
  V --> S
  S --> R[Versioned proposal or qualified report]
```

Apply half-open intervals on an elapsed timeline and retain local date, zone and offset for display. Constrain worker slots individually so a multi-skilled person cannot serve two operations simultaneously. For serial oven loads, choose ordering and reserve each directional transition with its declared resource and labor demands. Keep a passive reservation distinct from active tasks nested within it. Solve the known model only when the necessary domains can be constructed; omit any unverified dimensions from claims, recording precisely which constraints could not be checked. Never construct witness values using made-up durations, capacities or eligibility.

For KTD3, branch over all legal minute starts, eligible distinct worker assignments and oven orders with their applicable setup placements. Each complete model assignment must remain reachable unless a checked hard constraint rules it out or a sound lexicographic lower bound rules out improvement over a validated incumbent. Prefer no objective pruning until its soundness is established. Use a monotonic search clock and count each visited partial or complete assignment, including those pruned on entry. Check limits during branching and candidate validation so root-domain preparation or a long loop cannot bypass the time ceiling. Record counts, elapsed search time and termination reason. A candidate that fails independent validation is an engine error, not evidence that a branch is infeasible; fail closed without a proof claim.

```mermaid
flowchart TB
  I{Model can be constructed?} -->|No| N[Validation diagnostic or not evaluated]
  I -->|Yes| E{Engine error?}
  E -->|Yes| D[Engine diagnostic only]
  E -->|No| T{Search proof established?}
  T -->|Yes| P{Checked incumbent?}
  P -->|Yes| O[Proven optimum]
  P -->|No| X[Infeasible]
  T -->|No, search stopped| W{Checked incumbent?}
  W -->|Yes| F[Feasible]
  W -->|No| U[Unresolved]
```

| Search evidence | Report semantics |
|---|---|
| Validated witness, no optimality proof including at budget stop | `feasible` for the stated model; include score, and the stop reason when applicable. |
| Complete proof over the stated model of no solution | `infeasible` only for that model. Identify independently established conflicts where available; if no conflict was isolated, name the checked scope and proof basis without attributing failure to a particular rule. |
| Limit/interruption, neither proof nor validated witness | `unresolved`; no inferred conflict or feasibility. |
| Validated witness plus optimality proof for the declared objective | `proven_optimum` for that model, horizon and objective only. |
| Invalid input/model, or missing evidence that prevents constructing a solve | Validation diagnostic or not evaluated, separately from search status; no solver proof. |
| Independent checker rejects a candidate accepted by search | Engine diagnostic only; no proposal or solver proof. |

Coverage is independent of search status. A known-subset result always names excluded constraints and cannot establish full feasibility or full-scope optimality. A conflict observed on a branch is not a proof that every branch fails. Distinguish that diagnostic from a conflict established over a fixed interval, such as two mandatory simultaneous assignments and one confirmed eligible person.

### Deferred Implementation Details

U2 will establish domain iteration order, candidate representation, any sound pruning and measured completion on the shipped fixtures. U3 will settle report field names and presentation. None changes the agreed objective, model bounds or proof rules.

---

## Implementation Units

### U1. Freeze synthetic inputs and project snapshot contacts

- **Goal:** Form an immutable, version-qualified input from the selected fixtures. **Requirements:** R1, R2, R5, R6. **Dependencies:** None.
- **Files (proposed):** `src/features/optimization/fixtures.ts`, `src/features/optimization/model.ts`, `src/features/optimization/model.test.ts`.
- **Approach:** Validate source references and compile the model using KTD2–KTD5. Bind regular staffing to declared shifts intersected with known availability. Keep eligible extra intervals separate from regular time and distinguish unknown skill or availability from known absence. Classify missing inputs as either preventing construction of a meaningful model or limiting explicitly named coverage.
- **Patterns:** `src/features/production-plans/snapshot.test.ts` and `src/features/workforce/snapshot.test.ts`.
- **Test scenarios:**
  - OPT-AC-001: project a one-worker bread/roll plan with no optional adapters, preserve both revisions and publication keys, and expose an omitted wait-window source.
  - A pinned revision differing from newer source content projects the selected content only. A mismatched publication or foreign revision key is rejected.
  - A worker on a break is unavailable whether the break is paid or unpaid; sourced applicable rest excludes the declared interval. Unknown skill is not eligible and stays unverified; known absent is a staffing constraint. Reject a cyclic graph and a non-minute-aligned instant without rounding.
  - Reject an over-bound expanded model even if the unexpanded graph fits. Missing evidence is reported separately from malformed input and never yields an infeasibility proof.
- **Verification:** Fixtures drive the validated model without a database or source mutations. Qualification records identify missing inputs by scope and source.

### U2. Search the constraint model and qualify proof

- **Goal:** Produce checked alternatives and evidence-backed termination. **Requirements:** R2–R6. **Dependencies:** U1.
- **Files (proposed):** `src/features/optimization/solve.ts`, `src/features/optimization/witness.ts`, `src/features/optimization/solve.test.ts`.
- **Approach:** Apply KTD2, KTD3, KTD5 and the result table. The witness checker reconstructs assignments, reservations and score from the compiled model and candidate, not from search caches, branch predicates or a claimed score. Compare tiny cases against a separate exhaustive test oracle without pruning.
- **Patterns:** `src/features/process-execution/evaluate.test.ts` for segment/capacity semantics, not for proving search.
- **Test scenarios:**
  - OPT-AC-002: overlapping 06:00–06:20 work cannot share one qualified person. A second unqualified person and free time after 08:00 do not solve the fixed overlap; a qualified second person or an allowed stagger can. An enforced 30-minute technology window rejects a 45-minute wait and reports the sourced limit.
  - OPT-AC-003: Pin a 24-piece partition on 20-piece capacity and require a 240→180°C adjacency through declared fixture timing or precedence. Assert conservation across at least two loads and the reserved 15-minute transition. Missing capacity or transition evidence cannot produce a fully checked oven schedule.
  - OPT-AC-004: a non-DST fixture retard from 20:00 for ten hours ends at next-day 06:00 with uninterrupted cold occupancy, no 600 person-minutes of passive labor, and separately assigned folding.
  - OPT-AC-005: exhaust an impossible hard-cutoff case; force a deterministic interruption before any witness and after a checked witness using one person's declared 30-minute extra block; exhaust a small optimization case and match the oracle. Assert distinct proof/status outputs and catch a deliberately invalid proposed witness.
  - Check the hard deadline exactly at completion and one minute late. For soft dues, prefer less total tardiness even when that uses more eligible extra person-minutes, then prefer fewer extra person-minutes at equal tardiness. Without a declared eligible block, reject work outside regular availability rather than penalizing and accepting it.
  - Exercise node-first and time-first stops independently, including while a candidate remains unchecked. Only a previously validated incumbent survives a stop. A validator disagreement yields an engine error, not a schedule or proof.
  - A flexible early operation would block a tighter operation under first-fit; rearranging start/order yields a checked schedule, proving the runner is not just replaying the greedy result.
- **Verification:** Results agree with the oracle on the tiny proof cases. Forced stops test semantics independently of machine speed; a real run records actual stop and bound evidence.

### U3. Expose one offline execution and record its limits

- **Goal:** Let a planner or reviewer select and compare bounded fixture receipts. **Requirements:** R1, R5, R6. **Dependencies:** U1, U2.
- **Files (proposed):** `scripts/constraint-scheduler-demo.ts`, `src/features/optimization/report.ts`, `src/features/optimization/report.test.ts`, `src/tests/constraint-scheduler-cli.test.ts`, `docs/verification/constraint-scheduler.md`.
- **Approach:** Use KTD1 and report the evidence and qualifications governed by KTD3 and KTD5. Provide readable Polish labels with structured status keys. Distinguish command/input errors from valid domain outcomes. No arbitrary file, URL, credentials or application write path.
- **Patterns:** Follow the claim separation in `docs/verification/production-plans.md` and `docs/verification/workforce.md`.
- **Test scenarios:**
  - Execute the actual entry point for bundled feasible and proof-of-infeasibility cases and assert their pinned sources, status, qualifications, and proposal/conflict content.
  - Unrecognized case IDs and attempts to pass a file or URL fail with no solve. Dropping capacity from a bundled case never prints a clean success summary.
  - Re-running a pinned case preserves input and objective identity even if a wall-clock stop changes the run outcome. Selecting the revised fixture produces a distinguishable report and cannot change the prior one.
- **Verification:** Capture offline executable results and known omissions at the tested SHA. Do not claim connected integration, unchanged DB contents from an unexecuted integration check, or release approval.

---

## Verification Contract

During implementation, use the repository's `npm run test`, `npm run typecheck`, and `npm run lint`, plus the real fixture entry point on the repo runtime specified in `.node-version`. Record actual case outcomes, bounds, dates, SHA, and checks not run. The focused result mapping and real-model tests must both pass; a mocked timeout is not performance evidence. Run affected PRC regressions if shared helpers move. Connected/browser/build and release verification are not substitutes for fixture proof and are not planned for this slice.

---

## Definition of Done

- U1–U3 demonstrate OPT-AC-001–005 for the explicitly declared synthetic scope, with both one- and two-person cases.
- G1/G2 decisions and executed evidence are recorded, and reports keep search proof separate from missing-constraint coverage.
- No abandoned engine code, unintended dependencies, source mutations, actual-data path, or unsupported release claim remains. Fixture completion alone does not close the connected or release gates.
