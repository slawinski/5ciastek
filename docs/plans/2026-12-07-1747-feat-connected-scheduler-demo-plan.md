---
title: Connected Synthetic Scheduler Demo - Plan
type: feat
date: 2026-12-07
deepened: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Connected Synthetic Scheduler Demo - Plan

## Goal Capsule

- **Objective:** A planner can tell whether a synthetic bread-and-sweet-roll production day can be scheduled with the supplied people and equipment, and see what the result does not establish. A reviewer can verify which saved inputs drove that result.
- **Means:** A local CLI uses the existing solver after an authenticated, exact read of both sources on a runner-owned disposable SQLite database (KTD1–KTD4).
- **Authority:** [TASK-OPT-001](../projects/optimization.md#task-opt-001) owns delivery state. [OPT](../specs/optimization.md) and [PRC](../specs/process-execution.md) own scheduling behavior; [PLN](../specs/production-plans.md), [WRK](../specs/workforce.md), and [REC](../specs/recipes.md#rec-req-001) own the source contracts. Baseline: `feat/connected-scheduler-demo` at `4c06e04`.
- **Stop:** Deliver connected synthetic execution evidence only. The caller authorizes implementation separately. Neither this plan nor successful synthetic execution authorizes actual use or release.

---

## Product Contract

### Summary

Run the existing constraint solver against pinned synthetic PLN and WRK revisions read from SQLite under one authenticated actor. Show that changing each revision changes a scheduling input, that old pins still reproduce the old input, and that denial produces no proposal.

### Problem Frame

The [offline run](../verification/constraint-scheduler.md) proves search behavior on bundled projections, not that an actor can retrieve and schedule the intended saved versions. A draft can be newer than the approved or published revision, a publication can be cancelled, and authenticating does not grant every source read. Even a correct schedule would mislead if it used the wrong revisions.

### Requirements

**Source and access**

- R1. Read exact synthetic PLN and WRK snapshots under the same authenticated actor, using parent key, revision ID and version. Identify the selected revision separately from source approval/publication state and retain the pinned recipe publication per item. [OPT-REQ-001](../specs/optimization.md#opt-req-001), [PLN-REQ-001/004/005](../specs/production-plans.md#pln-req-001), [WRK-REQ-001/003/005](../specs/workforce.md#wrk-req-001), [REC-REQ-001](../specs/recipes.md#rec-req-001).
- R2. Fail closed on missing authentication, denied sources, mismatched pins or unowned targets. Do not solve, print source bodies or substitute a current, latest or offline input when a required read fails. [Server access policy](../engineering-assurance.md#ass-access).
- R3. Accept only bundled demo selections on a fresh SQLite target owned by this invocation. Fixture setup may write its own synthetic inputs and accounts; the solve may not change source or business state or persist a proposal.

**Solver and evidence**

- R4. Preserve [offline G1/G2](2026-12-07-1322-feat-synthetic-constraint-scheduler-plan.md#key-technical-decisions) for this same bounded synthetic model, including objective, search limits, witness validation and separate search/coverage qualifications. Use stored PLN quantities and deadline instants and stored WRK planning data; supply PRC resources and applicable rest/extra evidence separately. [OPT-REQ-002–005](../specs/optimization.md#opt-req-002), [PRC-REQ-001–003](../specs/process-execution.md#prc-req-001).
- R5. Produce sanitized, versioned connected receipts with exact source and assumption provenance, and executed evidence for changed PLN and WRK inputs, pinned replay, access denial and unchanged business rows. A connected receipt is neither approval nor observed work or occupancy.

### Acceptance Examples

- AE1. Covers R1, R4, R5. When both sources have v1 and v2, the operator can run v1/v1 and then select the revisions independently. A later draft does not change the pinned v1/v1 result input.
- AE2. Covers R2, R3. A logged-in baker who can read the demo PLN cannot read WRK. The connected call returns a sanitized denial, with no solver receipt or business-row change. A missing session likewise cannot solve.

### Scope Boundaries

- No actual accounts/data or configurable DB/import path. No new web UI, API endpoint, scheduler role, migration, proposal store, or write-back. No ACTUAL release, real-day feasibility, payroll, attendance, EVT or DEC-002 decision. DEM, B2B, FER and WRK recommendations are not inputs.
- No Gantt/edit/accept, utilization/plan–actual or scenario comparison ([TASK-OPT-002–004](../projects/optimization.md#task-opt-002)). Repeat and changed-pin examples are verification, not a comparison product. The offline plan and executable remain separate.

---

## Planning Contract

### Baseline Evidence

- `package.json` and `docs/index.md` identify the target stack at this SHA: Payload and SQLite adapter `3.94.2`, Next `16.4.6`, Node `24.22.3` from `.node-version`, and existing `tsx` script and isolated DB test conventions. No new runtime or dependency is needed.
- `src/features/production-plans/service.ts` returns filtered history, approvals and current receipt through `readPlan`; OPT must pick the exact authorized row. `src/features/production-plans/access.ts` limits bakers to their own plans and excludes the whole plan if any historical referenced publication is inaccessible. Administrators do not have the baker ownership restriction. This increment must not narrow the existing history ACL to a selected-row-only check.
- `src/features/workforce/service.ts` returns `head`, `official`, explicit `selected` and current receipt separately through `readWorkforce`; a cancellation leaves `official` null. WRK's service and collection guard in `src/features/workforce/access.ts` are administrator-only. Both read services already use actor-bound requests, enforced collection access, and their own read transactions. The CLI must not supply append authority or replace these calls with raw reads.
- `src/features/optimization/model.ts` already checks parent/ID/version and expects strict reduced shapes. `report.ts` already calls compile and solve, separates coverage from proof, and builds input/result IDs. Its existing qualification explicitly says offline, so connected output needs an explicit, separate context. `fixtures.ts` combines model assumptions and mock source bodies; the latter are not connected input.

### Assumptions

- A developer-operated CLI and a reviewable receipt satisfy this demonstration. No planner-facing selection UI or requirement to open an already-running instance was supplied.
- A small set of bundled pin pairs is sufficient. There is no concurrent source writer in the owned setup, so independently read immutable versions constitute the input pair; the run does not claim a cross-service atomic view of mutable current pointers.

### Key Technical Decisions

- KTD1. **Make the target, never accept one.** Add a separate `tsx` entry point taking only a finite case ID, including one bundled evidence case that runs baseline, each changed pin, replay and denial against the same owned target. Create a fresh private, symlink-free temp directory and canonical local SQLite path and generate a per-run secret. Invoke `scripts/migrate.mjs` once on the new, not-yet-existing DB file with matching confirmation; the wrapper runs migrations in production mode. Use the existing test-mode no-schema-push config for the later Payload process. Establish the owned target before loading config and check the effective adapter target before seeding or reading. Paths, URLs, credentials, role flags, raw IDs, stdin data and imported DBs are not inputs. Do not inherit caller target, backup, confirmation or authentication settings. Close handles and clean only the target this invocation created. Capture setup chatter separately from structured receipts, and emit only sanitized failure summaries. No bake-off: a web surface would add routes and browser-session work without proving additional requested behavior. Governs R2, R3.
- KTD2. **Authenticate and use the domain read owners.** Setup seeds fictional users and calls supported REC/PLN/WRK write paths. Use Payload login and the resulting in-memory session with `payload.auth` to resolve the real actor on the same target. Use that single actor for `readPlan`, `readWorkforce` and any exact publication read. Never use a seeded DTO, a privileged user lookup or a substitute administrator for the solve. The [Payload Local API guidance](https://payloadcms.com/docs/local-api/access-control) confirms that user operations require explicit access enforcement and the authenticated actor; `src/features/quality-journal/access.ts` and `src/tests/quality-journal.integration.test.ts` already demonstrate the header/session handoff on the pinned stack. Prove a WRK denial with a baker who owns and can read the same PLN and recipes; exercise PLN denial separately before WRK can mask it. Governs R1–R3.
- KTD3. **Project only after both source reads succeed.** Pin the authorized PLN history row, WRK `selected` row, and exact REC IDs/version keys carried by the frozen PLN items. Check those publications under the same actor with enforced access rather than treating fixture IDs as persisted IDs. Record matching PLN receipt/current relation and WRK current receipt/official relation separately from selected inputs. Mark selected drafts as variants; label cancelled or superseded selections as historical, never current. For WRK historical provenance use the corresponding receipt if asserted, not a guess from `head` or the absence of a match on a single page. Map explicit minimal snapshot fields onto the existing compiler shape: PLN item ID, publication pin, quantity and deadline; WRK zone, synthetic worker ID, skill ID/state, availability, frozen shift/break instants and break payment. Map PRC product assumptions to the two exact item/publication pins and labor policy to the exact WRK pin and synthetic worker IDs. Keep attached PRC assumptions fixed across the revision comparison; do not reconstruct an operation graph from REC prose or carry fixture source bodies into the solve. Reject incompatible contacts rather than inferring a match or a new batch partition. Governs R1, R2, R4.
- KTD4. **Reuse compilation, search, witness checking and report logic.** Hard due times remain mandatory. Objective v1 minimizes total positive soft tardiness at declared completion milestones, then assigned person-minutes overlapping explicitly eligible extra intervals. Keep the 2,160 elapsed-minute, whole-minute horizon, up to two products and two workers, one oven and one cold resource, pinned partitions and at most 12 expanded operations including setup. Keep the existing 100,000-node or 2,000-ms search stop, whichever comes first. The connected receipt adds explicit synthetic SQLite provenance and selected lifecycle labels without changing the offline invocation or receipt. Retain the compiled-input and result identity semantics; do not fold mutable current-status labels or runtime telemetry into solver input identity. Only display data from successful authorized reads. A transport/access/pin failure is not `infeasible`, `unresolved` or missing evidence within a valid model. Governs R2, R4, R5.

### High-Level Technical Design

```mermaid
flowchart TB
  CLI[Bundled case] --> Guard{Own fresh SQLite target?}
  Guard -->|No| Stop[Sanitized failure, no solve]
  Guard -->|Yes| Seed[Setup only: migrate, save synthetic revisions, sign in]
  Seed --> Auth{Resolve session actor}
  Auth -->|Denied| Stop
  Auth -->|Actor| Reads[PLN history plus REC reads, then WRK selected read]
  Reads --> Pins{Both sources authorized and all pins match?}
  Pins -->|No| Stop
  Pins -->|Yes| Project[Minimal snapshot contacts plus named PRC and labor evidence]
  Project --> Solver[Existing compiler, exact search and witness checker]
  Solver --> Receipt[Qualified connected receipt]
```

| State | Selected source interpretation |
|---|---|
| PLN v1 approved, v2 saved | v1 is current approved; explicit v2 is a draft variant. |
| PLN v2 approved by setup | Pinned v1 is historical approved, not current. |
| WRK v1 published, v2 saved | v1 is official; explicit v2 is a draft variant. |
| WRK v1 cancelled by setup | `official` is null; pinned v1 is historical/cancelled, not current. |
| Read denied or exact identity unavailable | No snapshot projection and no report from the solver. |

### Risks and Dependencies

- **Wrong target or lifecycle leakage:** The demo implementer owns KTD1 preflight and cleanup proof; the reviewer checks that neither the script nor a shipped helper can attach to a caller's database. Recheck on changes to config/runner startup.
- **Actor confusion or protected source disclosure:** The implementer owns the U2 real-session and access-denial matrix. The reviewer checks there is no second actor, bypass path or raw exception/source dump. Do not log account IDs, names, credentials, tokens, private source text or cancellation reasons.
- **False connected proof:** The evidence owner records independently read persisted rows and solved-field assertions, not just receipt IDs or fixture expectations. Report a timeout or gap as observed, not as success. Next.js build and browser evidence do not substitute for this CLI proof.
- [TASK-PLN-001](../projects/production-planning.md#task-pln-001) and [TASK-WRK-001](../projects/workforce.md#task-wrk-001) supply the read owners present at baseline. [OPT-SOLVE](../decisions.md#request-classification) permits a scoped objective and budget, not general policy. [TASK-ASS-006](../projects/engineering-assurance.md#task-ass-006) and [release approval](../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania) remain separate. DEC-002 is not triggered because this path reads no actual event stream.

---

## Implementation Units

### U1. Provision the private synthetic CLI target

- **Goal:** A repeatable entry point can create the source histories and sessions without reaching any existing database. **Requirements:** R2, R3. **Dependencies:** None.
- **Files (proposed):** `scripts/connected-scheduler-demo.ts`, `src/tests/fixtures/connected-scheduler.ts`, `src/tests/connected-scheduler.integration.test.ts`, `package.json`.
- **Approach:** Implement KTD1. Seed two real recipe publications, two sibling revisions under each source parent, approval/publication receipts and an administrator plus owning baker on the same target. Preserve generated IDs for the bundled selection map, not source bodies for the adapter. Keep setup capabilities outside the solve path. Use the existing migration wrapper; add no schema changes.
- **Patterns:** `scripts/quality-journal-smoke.ts`, `src/tests/quality-journal.integration.test.ts`, `src/tests/production-plans.integration.test.ts`, and `src/tests/workforce.integration.test.ts` for temporary targets, seeding and exact SQLite assertions.
- **Test scenarios:**
  - Known case migrates a fresh target and independently reads both saved versions and receipt rows after setup. Paths and credentials never appear in output.
  - Unknown case, extra argument, file or URL fails before Payload opens. A pre-existing sentinel DB supplied through ambient config is untouched; a mismatched effective target aborts. A matching-looking path alone cannot establish ownership.
  - Setup or execution failure closes handles and cleans up only the runner's temp target; a neighbor sentinel survives.
- **Verification:** Run the entry point itself, not just the helper; check ownership/target behavior and cleanup on both outcomes.

### U2. Read exact snapshots under the authenticated actor

- **Goal:** Produce the minimal connected compiler input or stop without leaking data. **Requirements:** R1, R2, R3, R4. **Dependencies:** U1.
- **Files (proposed):** `src/features/optimization/connected.ts`, `src/features/optimization/connected.test.ts`, `src/tests/connected-scheduler.integration.test.ts`.
- **Approach:** Implement KTD2–KTD3. Keep the adapter behind the CLI's in-process ownership boundary rather than exposing an entry point accepting a database handle or actor from outside the demo. Use real SQLite and auth for boundary tests; use a focused spy only to assert no solve invocation on failure.
- **Test scenarios:**
  - An authenticated demo administrator retrieves v1/v1 while v2 heads exist. Explicit v2/v2 is labeled draft when appropriate; assert exact selected snapshot fields against saved records, not head or official defaults.
  - Isolated setup supersedes the PLN approval or cancels the WRK publication. Exact historical v1 still reads and carries the correct status; cancellation never creates a current WRK view.
  - A wrong parent, missing revision, wrong version or incompatible publication pin cannot fall back to another source. A source-read error after the first successful read yields no partial output.
  - Missing and invalid sessions, and a real baker session with a positive PLN control, deny before solving. On the PLN leg, check non-ownership separately from loss of recipe access. For the latter, follow the mixed-history setup in `src/tests/production-plans.integration.test.ts`: seed a public v1, a successor referencing a private publication and a public control plan while the owner is an administrator. Change only that fictional owner's role during setup and authenticate as the baker afterward. Pin the public v1 and assert the history denial with the control still readable. Assert both the PLN service denial and a sanitized connected failure, so WRK denial cannot stand in for PLN authorization proof.
  - Snapshot fields such as labels, account IDs, embedded recipes and WRK totals do not enter the compiler contact. Unknown skill or availability remains distinct from known absence; stored break instants are not recalculated from display totals.
- **Verification:** Check real failure and positive controls on the same fixture target. Distinguish auth/selection failures from solver or model diagnostics.

### U3. Run the existing solver and capture distinguishing evidence

- **Goal:** Demonstrate connected execution and leave a receipt a reviewer can check. **Requirements:** R3–R5. **Dependencies:** U2.
- **Files (proposed):** `src/features/optimization/report.ts`, `src/features/optimization/report.test.ts`, `src/tests/connected-scheduler.integration.test.ts`, `docs/verification/connected-scheduler.md`.
- **Approach:** Apply KTD4. Use a connected fixture based on the offline `basic` process, with the same 24 bread pieces in two 12-piece loads, 12 rolls, transition and overnight reservation. Keep its missing bread-bake wait window visible. Design the changed inputs as below; choose exact seed command details during implementation without changing the comparison or bounds. Keep seed writes out of the measured read/solve interval.
- **Test scenarios:**
  - Covers AE1. Run baseline v1/v1 with rolls soft due at 07:00 and compare PLN v2/WRK v1 with due at 06:55, in `Europe/Warsaw`. Assert the selected stored due instant reaches the solver and the 07:00 completion incurs five additional tardiness minutes with the same process, staffing and objective version.
  - Covers AE1. Run PLN v1/WRK v2 with the same process and deadline. Move `baker-a` onto a declared break during the 06:20–06:40 roll shaping and give `baker-b` confirmed skill and availability for that interval. Assert roll shaping moves from `baker-a` to `baker-b`. Supply a separately pinned labor policy for v2 with no inferred extra or rest for the new worker.
  - Rerun v1/v1 after the other selections on the same target. Assert identical input identity and the same projected sources; do not require identical timing or result ID if a budget stop changes outcome. A changed pin alone is not evidence that the changed scheduling field was consumed.
  - On the baseline run, check load conservation, 15-minute setup, continuous 20:00–06:00 cold reservation with no passive labor, and separately staffed folding. Assert a result qualified to the known subset. Missing construction evidence must be separately marked not evaluated, never a successful empty schedule.
  - Covers AE2. Compare independent, ordered row snapshots for REC publications, PLN revisions/relations/approvals and WRK versions/receipts before and after solves and denials. Verify no proposal write surface; do not claim login or setup made no writes. Preserve the existing offline CLI, result mapping and bounds regressions.
- **Verification:** Record exact selected pins, changed field/witness or score, proof/coverage/stop status, no-report denials, and business-row comparison from actual integration and entry-point runs. If a timeout prevents the distinguishing witness or score, report the proof incomplete rather than accepting a pin-only comparison.

---

## Verification Contract

- On the pinned runtime and lockfile, run the focused connected SQLite integration and real CLI, the existing offline CLI and optimization tests via `npm run test`, the integration suite via `npm run test:integration`, `npm run typecheck`, and `npm run lint`. Check the PLN/WRK source suites as part of the integration run.
- In the connected evidence document, record SHA, date, runtime, commands, observed outcomes, skipped checks and their impact. Use separate headings for the existing offline proof, new connected proof, and untested release concerns. Do not change the canonical task tracker into a second evidence log.
- No built HTTP/browser proof is required for a CLI with no new web route. No actual-data, restore certification, policy decision, branch protection or release claim follows from these checks.

---

## Definition of Done

- The runnable CLI and real-session evidence establish R1–R5: exact old and changed persisted pins, distinguishable consumption of each changed source, fail-closed access, and no business writes during solve or denial.
- The offline behavior and G1/G2 remain intact. Evidence states exactly what was demonstrated and does not claim full technology coverage from a known-subset result.
- Remove dead-end code and unsafe setup artifacts. No new data ingress, dependency, access rule, migration or application surface remains.
