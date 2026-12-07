# Production plans — implementation and operations

Behavioral authority: [PLN](../specs/production-plans.md), scoped by [TASK-PLN-001](../projects/production-planning.md#task-pln-001). This is the installed Next/Payload implementation, not an event recorder, solver, MRP adapter or new tenant model.

## Workspace and frozen data

- `/production-plans` creates a draft from specifically selected authorized recipe publications after shared sign-in.
- `/production-plans/[planKey]` reopens the saved head alongside the **separate** current approved revision.
- `?revision=<saved-record-id>` opens immutable, read-only history. The ID is not the displayed version number; it is always qualified by the plan identity. Unknown history is an error, never an implicit selection of the newest draft.
- Every saved item retains its stable item ID, publication ID/version key, original snapshot, positive integral quantity, optional SKU, explicit local deadline/offset/IANA zone and canonical UTC instant. Missing SKU stays absent.
- REC's `scaleRecipe` computes server-owned decimal-string gram masses. Known weighing quantities remain usable when starter composition is missing; percentages/hydration stay qualified. Displaying kg does not rewrite stored grams. No submitted mass or actor assertion is accepted.

## Actor and trust boundaries

| Actor | Read | Save/revise | Approve |
|---|---|---|---|
| Anonymous / editor | No PLN access | No | No |
| Baker | Own plans, subject to source authorization | Own plans | No |
| Administrator (initial manager mapping) | Installation plans, subject to source authorization | Installation plans | Yes |

Actions authenticate from the cookie session, validate strict command schemas and pass the actor into Local API calls with `overrideAccess: false`. REST cannot append revisions/approvals, even as an administrator. Collection hooks also deny update/delete and access-bypassing untrusted creates. The service append authority is a process-stable symbol, not a JSON flag; it requires an active transaction. This is not a new role hierarchy or a multi-company authorization scheme.

The ACL's privileged internal enumeration is used **only** to derive allowed record IDs before serialization. It does not return unfiltered bodies. A baker's ownership filter and the current publication access rules apply to stored snapshots, direct IDs, lists and populated relationships. If any revision's publication is inaccessible, the plan is hidden as a whole: an earlier visible approval must not be misrepresented as the current recipient version. Approval reads inherit the revision filter. Role downgrade/private-source denials are tested over both service and built HTTP surfaces.

The bounded installation currently materializes accessible IDs for these collection filters. This favors explicit, tested source isolation; it is not a claim of scalable pagination for a large installation. Revisit the query strategy with measured data if that boundary grows, without weakening source checks.

## History and transactions

`plan-revisions` and `plan-approvals` are append-only. Revisions have creator, author, prior revision, schema version and actor-scoped save request identity/fingerprint. Database unique constraints cover plan/version and author/request key. Approval receipts bind the saved revision, approver, prior approval and increasing approval number, with unique revision, plan/number and approver/request constraints.

The highest **committed approval number**, not the latest saved version, identifies current approval. Supersession is derived without updating historical records. Repeating a committed command returns its original identity; conflicting content/base under its recorded key is a conflict. A fresh key for an already approved target returns the original receipt. An old successful approval retry after a successor remains historical and does not restore the old version as current.

PLN uses its own actor boundary over the [durable local-file SQLite adapter](mvp-zero.md), not the scenario administrator-owner transaction helper. BEGIN IMMEDIATE, source/permission reads, expected-head/base checks, append and COMMIT share one authenticated request/connection. A missing transaction fails closed. A rejected writer lock yields a retryable conflict; failed COMMIT yields **unconfirmed persistence**, never success. Explicit retry retains the same command identity. There is no automatic background retry or offline synchronization.

The recipient projection also shares a serialized transaction across revision and receipt reads. It appends nothing, but can report lock contention: the single-host adapter intentionally favors a coherent current/history view over interleaving a new approved head into an old revision list. The integration test attempts an actual concurrent writer during a read and verifies that it cannot create a mixed projection.

## Additive migration and recovery

New schema: `20261127_160015_production_plans`. Existing migrations are unchanged. Generated Payload types and the schema snapshot accompany the migration. Required creator/author/approver relationships do not cascade deletion into plan records. Users lifecycle hooks reject single/bulk removal of any audit-linked account, including a subsequently downgraded account. This is a technical history safeguard, not an indefinite-retention policy.

Use Node from `.node-version`, `npm ci`, explicit `PAYLOAD_SECRET` and an absolute local `DATABASE_URI`. The existing confirmed migration wrapper remains authoritative:

```sh
CONFIRM_DATABASE_URI="$DATABASE_URI" VERIFIED_BACKUP_PATH="$VERIFIED_BACKUP_PATH" npm run db:migrate
```

For an existing target, stop writers, back up the database and necessary environment configuration, restore to a **different nonpublic isolated target**, and read back publications, scenario/comparison history and PLN bodies/current/history before declaring the backup verified. Only then migrate the authorized target. The wrapper rejects an unconfirmed target or absent/same-file backup. Do not use test scripts or migration down against an unknown or live DB.

Preferred operational rollback: stop the application and restore a verified pre-migration backup with its compatible application revision. The additive `down` function is tested only on a disposable populated copy: it **destroys PLN history**, drops dependants before required revision relationships with foreign keys enabled, and preserves legacy recipe/scenario/comparison records. Reapplying creates an empty PLN schema; it does not recover discarded plans. Restoration of a full PLN backup is separately verified in a new process, including exact masses, instants and approval chains. The existing injected-failed-migration suite verifies transactional DDL rollback on its confirmed isolated target without changing the source.

During unavailability, do not treat an unconfirmed command as approval. Preserve the displayed input, retry explicitly without changing command identity, or reopen the confirmed current state before preparing another revision. Coordinate operational work outside this tool under the plant's procedure; this application has no offline execution recorder.

## Local verification

Run the normal lint/type/unit/integration/build/security commands and existing recipe/scenario production smokes, then `npm run test:plans:production`. The PLN smoke owns a newly allocated OS-temporary synthetic database and loopback port **3197**, drives cookie-authenticated built actions plus REST denials, stops the server, restores to a separate target and reads back in a new process. It removes only its owned temporary directory. Its fixture helper refuses other target namespaces; no real users or live database are seeded.

For interactive browser work, after a build run `PLANS_BROWSER=1 npm run test:plans:production` with an explicitly supplied disposable `SMOKE_PASSWORD` of at least 32 characters in the environment. It prints `BROWSER_READY`, not credentials. Open the printed workspace URL and sign in with the synthetic `administrator@example.invalid` or `baker@example.invalid` account when prompted. SIGTERM/SIGINT to the smoke's owning Node process ends the hold, captures the final confirmed state (including deliberate browser edits), and completes stopped-server restore/readback before cleanup. Do not kill unrelated application processes.

## Assurance and real-use gate

Data classes: internal/business-sensitive quantities, deadlines and frozen recipes; personal account IDs and recording timestamps for creator/author/approver audit. PLN owns domain meaning; the implementer owns server/access/integrity tests; the deployment owner owns hosting, backups, access provisioning and actual-use approval. No workforce identity list, customer information, AI recipient, device or production event is added.

Before actual accounts/data, the controller/deployment owner must approve purpose, legal basis, minimal fields, authorized recipients, retention/deletion or anonymization, backup schedule and recovery objectives. No retention interval, RPO/RTO, bakery operating benefit, legal compliance or P0 approval is invented here. Account deletion requires that controlled retention procedure rather than silently deleting history. P1 event-recording and P2 device/AI/food-safety claims are not triggered by this synthetic quantity-plan demonstration.

PR [#56](https://github.com/slawinski/5ciastek/pull/56) was reviewed, passed its current-head CI and merged as `0c26e7fc400d82f7e02fbe07b1d0d92d778683e0`. Its retained test gaps are addressed by the bounded ASS-006 follow-up, whose review/CI remain separately qualified. Required-check activation and actual-data release approval remain deployment-owned. [Verification receipts](../verification/production-plans.md) distinguish those delivery facts, executed checks, failures and omissions from approval to deploy.
