---
title: PLN Assurance Evidence - Plan
type: test
date: 2026-11-29
deepened: 2026-11-30
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# PLN Assurance Evidence - Plan

## Goal Capsule

- **Objective:** Osoba odpowiedzialna za wydanie ma sprawdzalne dowody, że ponowienie zatwierdzenia i utrata dostępu do źródła nie zmieniają ani nie ujawniają zatwierdzonego planu.
- **Means:** Extend the existing migrated-database and built-server checks for three evidenced coverage gaps, then reconcile delivery receipts (KTD1–KTD4).
- **Authority:** `docs/product-plan.md` → `docs/projects/engineering-assurance.md#task-ass-006` → `docs/engineering-assurance.md#ass-release-evidence`, `#ass-access`, `#ass-integrity`; PLN behavior remains owned by `docs/specs/production-plans.md` and its installed architecture.
- **Slice:** TASK-ASS-006, bounded PLN regression/release-evidence increment. It supplies feature-scoped risk evidence under ASS-001 policy, without completing global ASS tasks. TASK-ASS-002 explicitly describes recipe operations; this plan does not relabel it as a PLN task.
- **Execution profile:** One test/evidence change with U1–U3 verification packets and U4 receipt reconciliation. Establish a new isolated branch/worktree from fetched `origin/main`, verify the base, and carry this plan there. The caller owns implementation, code review, PR, CI and eventual merge.
- **Stop condition:** A reproducible product-contract failure blocks the verification-only scope. Preserve the failing evidence, diagnose it and report the necessary behavior change explicitly before expanding implementation. Missing evidence never becomes a pass.

---

## Product Contract

### Summary

Przyrost uzupełnia dowody ponowień zatwierdzenia, odmowy odczytu całej historii po utracie dostępu do źródła oraz odmowy sfałszowanego dopisania przez uprzywilejowane Local API.
Wyniki mają wskazywać rzeczywisty kod, środowisko i zakres sprawdzeń.

### Problem Frame

PR [#56](https://github.com/slawinski/5ciastek/pull/56) dostarczył podstawowy PLN, ale pozostawił trzy jawne luki dowodowe w `docs/verification/production-plans.md#retained-pr-residuals--deliberately-unapplied`.
Dotychczasowe testy obejmują identyczne ponowienie, prywatną historię bez wcześniejszej publicznej wersji oraz odmowę dopisania przy włączonej kontroli dostępu.
Nie rozróżniają wszystkich wskazanych granic, na których osoba odpowiedzialna za wydanie ocenia integralność i poufność zatwierdzonego planu.

### Requirements

These are plan-local verification obligations, not new product decisions. The cited canonical owners retain authority.

**Zatwierdzenie i historia**

- R1. Ponowne użycie zatwierdzonego klucza z inną wersją lub podstawą musi dać konflikt bez zmiany zapisanej historii i aktualnego zatwierdzenia; identyczne ponowienie zwraca pierwotny wynik. Źródło: PLN-REQ-007/008, PLN-AC-006/007; `docs/engineering-assurance.md#ass-integrity`; istniejący kontrakt klucza w `docs/architecture/production-plans.md#history-and-transactions`.
- R2. Po utracie dostępu do publikacji w dowolnej wersji planu serwis, lista, REST i odczyt z populacją relacji odmawiają ujawnienia całego planu, także wcześniejszej publicznej wersji i jej zatwierdzenia. Źródło: PLN-REQ-004/007/008, PLN-AC-002/006/007; `docs/engineering-assurance.md#ass-access`; istniejący kontrakt całego planu w `docs/architecture/production-plans.md#actor-and-trust-boundaries`.

**Granica zaufania i dowody**

- R3. Sfałszowane przez JSON upoważnienie do dopisania musi zostać odrzucone przez hook obu kolekcji także przy `overrideAccess: true`, bez zmiany danych. Źródło: PLN-REQ-007/008, PLN-AC-006/007; `docs/engineering-assurance.md#ass-access` i istniejąca granica symbolu w architekturze PLN.
- R4. Wyniki zawierają SHA, datę, środowisko, wykonane sprawdzenia i pominięcia oraz zweryfikowany wynik scalenia PR #56. Źródło: TASK-ASS-006, `docs/engineering-assurance.md#ass-release-evidence`, `docs/projects/README.md#common-evidence`.
- R5. Zmiana zachowuje zachowanie produkcyjne; potwierdzony defekt wymaga jawnej diagnozy i rozstrzygnięcia rozszerzenia zakresu. Źródło: instrukcja użytkownika.

### Acceptance Examples

- AE1. **Covers R1.** Po zatwierdzeniu P/v1 kluczem K zatwierdzenie v2 z K albo zmiana samej podstawy pod K kończy się konfliktem. Ponowienie oryginalnego polecenia zwraca ten sam receipt, a zatwierdzony później v2 pozostaje aktualny.
- AE2. **Covers R2.** Ten sam autor zatwierdza publiczny P/v1, następnie P/v2 zawierający publiczną i prywatną publikację. Po zmianie administrator → baker nie odczytuje żadnej części P; v1 nie wraca jako aktualny. Własny, wyłącznie publiczny plan kontrolny nadal jest widoczny.
- AE3. **Covers R3.** Administrator z rzeczywistą transakcją przekazuje zwykły JSON w `planAppend` i poprawne dane dopisania przez Local API z obejściem ACL. Każda z obu kolekcji zwraca hookową odmowę, a niezależne połączenie widzi niezmieniony stan.

### Scope Boundaries

The selected increment is executable evidence for R1–R4 under R5. It does not implement another PLN feature or replan the completed PR #56 flow.
No runtime, dependency, schema, migration, UI or ACL change is planned. No legal/real-data approval or activation of branch protection is claimed.
An additional access framework, retry mechanism, test-only production collection and generalized evidence ledger were considered and are not built: the inspected contracts already contain the required mechanisms. A demonstrated defect is the condition for reconsidering that boundary.

#### Deferred to Follow-Up Work

Full ASS-006 enforcement activation and ordinary-merge denial evidence require a separately bounded control exercise with actual repository capabilities.
Actual-data privacy, retention and recovery-frequency approvals remain with deployment/domain owners. ASS-004 event semantics, ASS-007 lineage and PLN-002 adapters are separate tasks.
The scenario-template validation issue already qualified in PLN publication evidence remains scenario-owned.

---

## Planning Contract

### Baseline and Priority

The priority rationale in `docs/plans/2026-11-27-1647-feat-approved-production-plans-plan.md#portfolio-priority-and-selection` selects ASS after PLN. The user confirmed that priority and delegated the bounded selection.
The three retained verification gaps are ready because their services, collections, fixtures and real HTTP harness already exist. This is lower-cost, directly actionable assurance work on the newly authoritative plan.

Read-only GitHub evidence on 2026-11-29 confirms PR #56 is MERGED into `main`, merged at **2026-11-29T18:43:02Z**, with merge SHA **0c26e7fc400d82f7e02fbe07b1d0d92d778683e0**.
Its `verify` check succeeded: [CI job](https://github.com/slawinski/5ciastek/actions/runs/46296526702/job/141451659882). The GitHub review-decision field is empty; do not invent an approving GitHub review or infer enforcement.
Read-only revalidation on **2026-11-30** reconfirmed the merge identity and successful check above. The research checkout at **67f75e6** has the same tracked tree as fetched `origin/main` at that merge SHA; the different commit identity reflects squash history.
Implementation must use a new isolated base from `origin/main`, rather than add work to the merged feature branch. Preserve the original root checkout and unrelated `docs/ideation/` work.

### Key Technical Decisions

- KTD1. **Extend existing real-boundary checks.** Use `src/tests/production-plans.integration.test.ts` for SQLite/service/Local API proof and `scripts/production-plans-smoke.ts` for cookie actions and REST. Their synthetic isolation and independent readback already fit R1–R3. A mock ACL test cannot establish hook or HTTP behavior.
- KTD2. **Make each denial distinguish its intended boundary.** Change one command field at a time for R1. For R2 use a same-owner mixed history plus an unaffected public control. For R3 supply an administrator, an active transaction and otherwise valid unique data, asserting the hook's 403/error identity rather than accepting any rejection. This avoids false passes from ownership, missing transactions, validation or uniqueness errors.
- KTD3. **Use explicit installed-stack access settings.** Keep `overrideAccess: false` and the authenticated actor on all ordinary reads and commands; only the R3 attack intentionally uses `true`. Exercise the existing collection `beforeChange` guard through Local API, passing the actor, JSON context and active transaction on the same request. Current [Payload Local API documentation](https://payloadcms.com/docs/local-api/access-control) supports explicit access enforcement and request threading, but Context7 served current documentation because 3.94.2 was not indexed. Its default-access and SQLite transaction recommendations do not replace this repository's custom serialized adapter contract. No adapter or dependency change follows from that documentation.
- KTD4. **Reconcile receipts at their existing owners.** Append new executed evidence in `docs/verification/production-plans.md` and link it from the selected ASS-006 section. Reconcile PLN delivery in its task section using verified PR #56 evidence. Preserve prior failures, unapplied-finding history and scope qualifications; do not retroactively relabel an old failed or missing check as passed.

No bake-off is needed: the existing real-database and built-server mechanisms are established and no consequential implementation mechanism remains open.

### Assumptions

These are unconfirmed agent selections under the user's autonomous priority authority, not session-settled product decisions.

- AS1. A single TASK-ASS-006 PLN evidence slice is the appropriate next bounded ASS increment. Its broad release-regression scope fits these checks; recipe-specific ASS-002 and recorder-specific ASS-004 do not own them.
- AS2. Existing implementations satisfy R1–R3. Static trace supports that expectation but does not establish a runtime result; R5 governs a failing characterization.
- AS3. Installation-wide administrator and own-plan baker rights remain exactly as documented in PLN architecture. This work does not approve that mapping for any new deployment.
- AS4. Refreshing PLN delivery receipts is proportional to this change. Any final `done` disposition requires review of its full existing common-evidence receipts, not the mere fact of a merge or this narrower test slice.

### Single-Pass Behavior Trace and Coverage Delta

This static extraction covers triggers, ownership, state changes and failure paths; no product checks ran during planning.

| Boundary | Existing behavior and evidence | Missing distinguishing proof |
|---|---|---|
| Approval request | `src/features/production-plans/service.ts` fingerprints parsed commands, looks up approver/requestKey, conflicts before target handling, and returns the original receipt on an identical replay | Existing integration tests change save content, replay approvals and reject stale approval bases under fresh keys; they do not change revision/base under an already committed approval key |
| Whole-plan reads | `src/features/production-plans/access.ts` enumerates the actor's revisions, denies every revision of a plan if any publication is inaccessible, then derives approval visibility from allowed revisions | Existing private-only downgrade tests cannot detect fallback to an earlier public approval |
| Append trust | `src/features/production-plans/access.ts` requires a symbol, transaction and operational role; `src/collections/production-plans.ts` independently repeats that test in `beforeChange` and limits approvals to administrators | Existing forged context tests use `overrideAccess: false`, so ACL rejection can mask a missing hook guard |
| Service projection | `readPlan` reads revisions and approvals in one serialized transaction, errors when no visible revision exists and derives current from highest visible receipt; `listPlans` projects filtered revisions | Without R2 proof, a weakened ACL could return older public history as a superficially valid current plan |
| HTTP | `plan.actions.ts` resolves cookie actors; smoke helpers call built actions and REST at depth 5 | Existing HTTP downgrade covers a private-only plan, not mixed approved history and a visible control |

The immutable-body and receipt owners are PLN; recipe publication authorization remains owned by REC. No persistent stream semantics or new DEC-002 decision is involved. No mass calculation is changed, so DEC-001 is not reopened.

### High-Level Technical Design

The verification changes observe the existing boundaries rather than introducing a new path.

**Data-flow sketch:** cookie action / REST request → authenticated actor → service and collection ACL → stored body or denial; Local API attack → ACL bypass → collection hook → denial. Independent SQLite readback observes committed rows after each attempted mutation.

**Lifecycle sketch:** public v1 approved → mixed public/private v2 approved → same owner downgraded → P absent from every actor-visible history/current projection. A separate public control remains visible through the same read paths.

**Decision sketch:** committed key + identical command → original receipt; committed key + changed revision or base → conflict; source-denied plan → whole-plan denial; JSON append claim with ACL bypass → hook denial. These are the existing branches distinguished by R1–R3.

### Risk, Data and Owner Map

All fixtures use synthetic internal/business-sensitive plan bodies and disposable personal-account references. Attackers modeled here are an authenticated caller reusing a key, a downgraded owner reading stored private snapshots and a Local API caller forging JSON context. No actual worker/customer data or external recipient is introduced.

| Threat / practical consequence | Control and trace | Observable evidence | Accountable role |
|---|---|---|---|
| Reused key approves different content | R1; PLN-REQ-007/008 | U1 conflict status, unchanged independent rows and current identity | Implementer; release reviewer |
| Older approval reappears after private successor is hidden | R2; ass-access; PLN-REQ-004 | U2 whole-plan absence with positive control and unrestricted committed-state comparison | Implementer; release reviewer |
| Stored private body leaks through deep relationships | R2; ass-access | U2 depth-0 and populated-depth list/detail/action responses omit both revisions/receipts | Implementer |
| ACL bypass makes JSON authority effective | R3; ass-access | U3 hook-specific 403 in both collections with active transaction and valid payload | Implementer |
| Receipts overstate completion or legal permission | R4; ass-release-evidence | U4 exact merge/check identities, qualified results and limited task-state update | Caller/release owner; deployment owner for actual use |

Persistence changes are confined to owned temporary fixtures; no new migration or operational recovery procedure is needed. Retain the existing migration/restore assertions and stopped-server readback.
Synthetic access evidence does not resolve actual-deployment legal applicability, retention or P0 release approval. No legal reviewer or operational approval is invented.

---

## Implementation Units

### U1. Distinguish conflicting approval-key reuse from identical replay

**Goal:** Prove R1 independently of stale-head and fresh-key behavior.
**Requirements:** R1, R5; AE1. **Dependencies:** verified isolated implementation base.
**Files:** `src/tests/production-plans.integration.test.ts`; `scripts/production-plans-smoke.ts`.
**Approach:** Extend the existing approval/successor fixture under KTD1–KTD3. Keep the original command immutable and capture ordered committed receipt/revision rows plus current identity with the independent client before each attempted reuse.
**Patterns to follow:** existing `approvalCommand`, `nextApproval`, `independent` client and built `action` helper.
**Execution note:** Characterize the installed behavior first; no runtime edit is justified by the absence of a test.
**Test scenarios:**
1. Covers AE1. After committing K for v1, change only `revisionId` to a real successor under K and require API conflict status 409; distinguish it from missing target or validation errors.
2. Change only `expectedApprovalId` under K from the original value to a different valid committed receipt ID and require 409. Keep plan, target, actor and key unchanged.
3. After both conflicts, assert exact receipt/revision rows and current identity are unchanged; replay the original command and get the original receipt without a row append.
4. After approving v2 with its own fresh command, replay K and return the old receipt while current remains v2. Exercise changed-key-payload conflicts and the identical replay through the built action, checking the existing serialized conflict category.
**Verification:** Both variants fail for the fingerprint conflict itself, authorized replay still succeeds, and independent committed readback agrees with service/action projections.

### U2. Prove mixed-history whole-plan denial after downgrade

**Goal:** Prove R2 without confusing source authorization with ownership denial.
**Requirements:** R2, R5; AE2. **Dependencies:** U1's shared fixture work, if any; no reliance on its newly added assertions.
**Files:** `src/tests/production-plans.integration.test.ts`; `scripts/production-plans-smoke.ts`.
**Approach:** Add a separate synthetic administrator-owner while retaining another administrator as the verification actor. That owner creates/approves public v1 and mixed-source v2 of P plus a distinct public control plan. Downgrade only the owner and obtain a fresh actor/session. Apply KTD2 to all assertions. Place these fixtures after existing fixed-count assertions or scope those assertions to their original plan so added fixtures do not invalidate unrelated concurrency/recovery checks.
**Patterns to follow:** existing private-publication creation and role-downgrade blocks; `listPlans`, `readPlan`, REST depth-5 checks and independent readback.
**Test scenarios:**
1. Covers AE2. Before downgrade, prove v2 is current and both approvals and frozen bodies are visible. Assert that a depth-populated approval actually contains its revision object, so the test exercises population rather than only IDs.
2. After downgrade, `readPlan(P)` denies and `listPlans` excludes P while still including the owned public control. Authorized administrator readback retains both P approvals and current v2.
3. Local API with explicit actor and access enforcement returns no P revisions or approvals at depth 0 and populated depth. Direct IDs for both public v1 and mixed v2 revisions/receipts deny. No response presents v1 as current or returns its frozen body.
4. Through the built server, fresh downgraded-cookie detail loading fails and list loading with no selected plan omits P but retains the control. REST list/detail on both collections at depth 0 and 5 has the same result. Check response bodies for distinctive fixture markers, not just HTTP status.
5. Positive REST control responses and pre-downgrade approval-to-revision relationships establish that the endpoints and population operate. Do not add locked-document fixtures as a population proxy; the approval's real `revision` relationship is the boundary under test. Retain the existing GraphQL-unavailable 404 check rather than inventing an exposed GraphQL surface.
6. Independent raw rows, including plan relationships, remain unchanged by denied and allowed reads. Whole-plan denial does not delete the stored plan or change its authoritative current approval.
**Verification:** No service, action, list, direct-ID or deep-relationship response leaks P or resurrects v1, while the same downgraded actor can still read its authorized control.

### U3. Exercise forged append authority past the collection ACL

**Goal:** Prove R3 at the hook boundary rather than through ACL or validation rejection.
**Requirements:** R3, R5; AE3. **Dependencies:** existing legitimate saved revisions/publications; U2 is not a prerequisite.
**Files:** `src/tests/production-plans.integration.test.ts`.
**Approach:** Use ordinary JSON context, a real administrator and a real transaction on each attempt under KTD2/KTD3. Supply valid revision data derived from the legitimate saved body, and valid approval data targeting an unapproved saved revision. Use fresh request keys and unused plan/version or approval-number combinations. Do not import `appendContext` or construct the real symbol. End each owned transaction safely according to the adapter's failure cleanup.
**Patterns to follow:** existing `createLocalReq` usage, explicit adapter transaction boundary and independent SQLite checks.
**Test scenarios:**
1. Covers AE3. For each collection, attempt Local API create with `overrideAccess: true` and `planAppend: true` in JSON context; assert hook-specific 403 and the immutable-history error identity.
2. Repeat with the symbol's textual key `5ciastek.plan-service-append` as the JSON value, proving a matching string is not authority.
3. Compare exact persisted revisions, receipts and relation rows through the independent connection after each denial; current approval stays unchanged. A legitimate service save/approval control still succeeds afterward, proving fixture validity and transaction cleanup.
**Verification:** Both collections refuse valid-looking untrusted appends even when their access callback is bypassed; no schema/uniqueness/lock error is counted as this proof.

### U4. Reconcile delivery and scoped assurance receipts

**Goal:** Give the release reviewer truthful R4 evidence and close the outdated merge-pending statement proportionately.
**Requirements:** R4, R5. **Dependencies:** U1–U3 results and the required verification chain.
**Files:** `docs/verification/production-plans.md`; `docs/projects/engineering-assurance.md` limited to TASK-ASS-006; `docs/projects/production-planning.md` limited to TASK-PLN-001; `docs/architecture/production-plans.md` only its outdated final delivery qualification if reconciliation requires it.
**Approach:**
1. Apply KTD4 with actual current-source receipts. Record the original #5 and soft-gap dispositions as followed up by this increment, preserving what earlier runs did not execute.
2. Attach PR #56's verified merge/check evidence and distinguish its squash SHA from the previous local source/review identities. Recheck the GitHub record during implementation; a successful `verify` run proves execution only.
3. Replace obsolete PLN publication-pending wording with the verified delivery facts. Assess its complete common-evidence record before any final state transition; retain in-progress with a named remaining gate when receipts are insufficient. Do not claim this narrow slice establishes all PLN acceptance anew.
4. Record TASK-ASS-006 as in-progress with this bounded slice's evidence and remaining global enforcement obligations. It cannot become done from this work. Do not mark ASS-001/002/003/005 completed.
**Test expectation:** none — document/evidence reconciliation has no new product behavior.
**Verification:** Links and SHAs resolve, every result is attributed to its executed source, previous omissions remain visible and task sections remain the only mutable delivery-state homes.

---

## Verification Contract

All commands below are planned implementation checks, not results of this research run. Use Node from `.node-version`, the lockfile, explicit synthetic secrets and owned temporary SQLite targets. Preserve earlier assertions; do not replace the comprehensive harness with only these new cases.

| Check | Existing command / method | Required evidence |
|---|---|---|
| Reproducible dependencies | `npm ci` | Required Node/npm versions and unchanged manifest/lockfile |
| Static checks | `npm run lint`; `npm run typecheck` | Added checks and helpers typecheck and lint |
| Unit/component regression | `npm test` | Existing behavior remains green; no fabricated new unit result |
| Database/service/hooks | `npm run test:integration` | U1–U3 cases execute on migrated disposable DBs with independent unchanged-state assertions and retained recovery cases |
| Built runtime | `npm run build` | Current source builds against an explicit isolated build target |
| PLN HTTP | `npm run test:plans:production` | U1/U2 real actions/REST pass, followed by existing independent restored readback |
| Adjacent runtime regression | `npm run test:production`; `npm run test:scenarios:production` | Existing recipe/scenario smokes remain green; preserve known separately qualified scenario-browser failure |
| Security | `npm run security` | Sanitized scan/audit results; applicable findings assessed under policy |
| Documents | Diff whitespace, link/anchor and receipt inspection | U4 exact identities, bounded task changes, no production source or migration edits |
| Review / delivery | Caller-owned focused code review and current-SHA CI | Tests prove the intended boundary; PR/merge receipts recorded only once verified |

No new UI is changed, so a repeated viewport/browser-design audit is not required for this slice; HTTP smoke is required. No behavioral skill evaluation applies, and no `release:validate` script exists in the inspected manifest.
If a characterization fails, first distinguish fixture/harness failure from a confirmed product defect. R5 blocks a silent runtime fix or weakened expected outcome. Record the failing assertion and diagnosis for the caller.

---

## Definition of Done

- R1–R3 have executed distinguishing database and applicable HTTP evidence at the implementation SHA, with no skipped case counted as a pass.
- Tests preserve existing successful replay, public access, current/history and migration/restore behavior and include the positive controls specified in U1–U3.
- R4 receipts are linked at the canonical task homes with exact scope, source identity, date, failures and omissions.
- TASK-ASS-006 remains globally incomplete; no actual-data, legal or repository-enforcement approval is inferred.
- The implementation diff contains only bounded tests/harness/evidence and this carried plan. Runtime behavior is unchanged unless an explicitly diagnosed defect receives a separate scope disposition.
- Abandoned test attempts and temporary fixture artifacts are removed from the diff; only owned synthetic temporary targets are cleaned up.
