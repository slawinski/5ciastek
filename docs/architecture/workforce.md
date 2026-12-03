# Manual workforce scheduling — implementation and operations

Authority: [WRK](../specs/workforce.md) and [TASK-WRK-001](../projects/workforce.md#task-wrk-001). `/workforce` creates manual schedules; `/workforce?page=N` pages recent revisions so older schedules remain discoverable. `/workforce/[scheduleKey]` edits the saved head alongside a separately pinned official publication. `?revision=<record-id>` is read-only history; history pagination preserves that selected revision. Labels containing a version point to that version, not implicitly to the newest draft.

## Models and actors

One schema/form set handles 1/2/5/N Worker snapshots and ShiftPlan intervals. Worker IDs remain stable across revisions of that schedule. There is no global HR registry or Worker/login mapping. Independent records in independently created schedules do not establish the same HR identity. Snapshot fields are label/alias, role, owner/employment/contract/other/unknown engagement, explicit skill states and known/unknown availability; no medical data is requested.

Only the existing administrator role can read/save/publish/cancel, including server actions, REST, list/detail/populated bodies and Local API. Editor/baker/anonymous users have no workforce rights. Actions use the actual cookie actor and strict schemas; immutable collection hooks require the private service capability, matching actor and an actual adapter session even when Local API ACL is bypassed. Audit-linked account deletion is refused pending a separately approved retention procedure, not an indefinite-retention policy.

## Time and lifecycle

The plant zone defaults to Europe/Warsaw. Each input endpoint requires local datetime plus explicit offset; gaps or inconsistent offsets fail. UTC instants and whole-schedule derived seconds are frozen server-side. Historical reads do not recompute the snapshot from current Worker data or current timezone rules. Changing display zone formats the same instants only.

Per Worker, union shifts before subtracting the union of **all** breaks. An overlapping shift cannot refill another shift's break. Known availability is unioned then intersected; known empty intervals mean known unavailable, unknown yields an unknown verified overlap. Paid planned time subtracts explicitly unpaid breaks; unknown rules or contradictory overlapping paid/unpaid declarations leave it unknown. This is conditional plan arithmetic, not attendance, wages or legal compliance.

Day/week/month accessible lists select shifts intersecting local date labels, excluding an endpoint at midnight. Totals explicitly refer to **Cały grafik**, never an unclipped total disguised as the selected day. Overlaps, outside-availability time, skill uncertainty and legal-use qualifications remain textual.

Immutable `workforce-plan-versions` and `workforce-publications` use the existing local-file serialized SQLite adapter. Save checks expected head **and** current receipt. Publication binds the saved head; a successor draft leaves the official version intact. Cancellation references the still-current publish receipt and observed head, requires a reason and may leave an existing successor draft. Old successful retries return their original fact without reactivating it. A never-published current successor may be explicitly published after cancellation; reactivating an already-published revision requires a new saved revision.

Request identity is actor + command kind + key. Its fingerprint binds normalized content and bases. Natural re-reads of an already-published target return the original fact without a new publication; do not treat a fresh no-op key as a new committed fact. UI retains an ambiguous command/key for retry, separates original result from current state, and synchronizes a returned newer head before permitting further edits. Read projections share a transaction and add no domain rows. BEGIN contention is a visible conflict; failed COMMIT is unconfirmed persistence, never success.

## Bounds, migration and recovery

Input limits: 1 MiB normalized input, 100 Workers, 500 shifts, 20 availability intervals per Worker, 20 breaks per shift and 50 skill entries per Worker. These are bounded validation limits, not measured production-capacity claims. History and recent-version metadata use pages of 20, avoiding all-history body hydration. Request transport retains the existing 8 MiB cap; no new dependency or framework is added.

Migration `20261203_121312_workforce` adds two non-locking tables/indexes. Nullable unique `publishedVersion` constrains only publish receipts; nullable unique `cancelledPublication` prevents repeated cancellation of the same publication, without colliding with its revision reference. Generated legacy lock-FK drift is excluded from the new SQL/snapshot; old migrations are unchanged. The REC destructive schema test unwinds workforce before older schema.

Use the existing confirmed migration/verified-backup [operations](mvp-zero.md#operations). Stop writers, restore-verify a separate backup with compatible code, then migrate the named target. Down destroys workforce history and is disposable-copy-only. Integration proves populated recipe/PLN/scenario/sales preservation; restored readback runs in a separate process and checks exact snapshots, publication chain and replay.

`npm run test:workforce:production` owns a disposable `5ciastek-wrk-smoke-*` database, loopback port 3195, generated credentials and built page/action/REST checks. `WORKFORCE_BROWSER=1` holds that owned server, writing its credential only to a mode-0600 local file; never print it. SIGTERM/SIGINT to its owning Node process captures the final confirmed state and completes stopped-server restore/readback before cleanup.

## Actual-worker release gate

This feature does not create WorkSession, LaborSegment, absence records, exports, payroll, costs, recommendations or automatic PLN links. Deployment/controller and responsible workforce/legal owners must assess purpose, minimization, recipients, retention/rights, actual scheduling handover and the applicable rules for engagement, rest, breaks and night work before actual workers. No universal norms, RPO/RTO, retention interval, formal-record label or actual-use approval is inferred from synthetic publication. [Verification](../verification/workforce.md) identifies executed checks and their limits.
