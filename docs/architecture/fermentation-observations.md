# FER batch observations: operation and recovery

[TASK-FER-001](../projects/fermentation.md#task-fer-001) owns delivery; the [FER specification](../specs/fermentation.md) owns behavior. Open `/fermentation-observations` directly; shared sign-in returns you to the workspace if you don't yet have a session. A batch opens at `/fermentation-observations/[batchKey]`; `?revision=<revision-id>` opens that exact, read-only version. This is a manual dossier, not an EVT stream, a prediction, or a release decision. The separate calculator and mock bake history are not evidence sources.

## Access and confirmation

A baker can write and read their own dossiers; administrators have read-only oversight; editors and anonymous visitors cannot open dossiers. Every read also requires current visibility of the pinned REC publication. The stored extract comes from that publication, not a later recipe draft. FER revisions and photo rows are not available through generic Payload CRUD. Photos are normalized JPEGs in SQLite, returned by a same-origin authorized route with `private, no-store`; the revision page carries a link, not the bytes.

One transaction commits the immutable revision and any associated image. The recording clock and actor are server-owned and distinct from the user-supplied occurrence time. If a save is unconfirmed, use the same command identity and inputs for retry; don't create another operation to compensate for an unknown result. A repeated identity with different inputs conflicts; a fresh operation based on an old head is stale. Review the current and pinned records before submitting a reasoned correction. Do not edit rows directly.

## Migration, backup and rollback

`20261207_111857_fermentation_observations` adds the revision and private photo tables. Run with the repository Node version and lockfile, a local `file:` database URI, and an explicit application secret. Use the confirmed migration wrapper:

```sh
CONFIRM_DATABASE_URI="$DATABASE_URI" VERIFIED_BACKUP_PATH="$VERIFIED_BACKUP_PATH" npm run db:migrate
```

For an existing target, stop or quiesce writers and take a consistent SQLite backup including the photo rows. Do not copy just the main file of a running WAL database. Protect the backup and required configuration (including the compatible app revision and secret, stored separately under controlled access). Restore a copy to a different nonpublic target and start a fresh process against it. Check REC pins; current, corrected and original records; actor, occurrence and recording clocks; image digests; role/read denials and retry receipts before accepting the backup. The migration wrapper's file checks do not replace this exercise. Operations owns backup frequency, retention, measured recovery time/size and RPO/RTO.

For rollback, stop writes and prefer restoring a verified pre-migration image with its compatible app revision. Preserve a restricted recovery copy of the newer state and account for confirmed writes since the backup before any cutover. Rehearse on an isolated copy. The migration `down` discards FER history and photos; never auto-run it against a live database. Reapplying creates empty FER tables, not recovered dossiers.

During an outage, use the approved manual log for batch/recipe version, measurement, occurrence time with offset/zone, source, recorder and gaps. Do not mark an unconfirmed save as recorded or collect photos outside the approved process. When restored, reconcile confirmed history and any pending retries against the manual log before entering missing facts; preserve the original occurrence time, source and reason for any correction. There is no offline sync.

## Local verification and browser hold

Build once with disposable build configuration, then run `env -u DATABASE_URI -u CONFIRM_DATABASE_URI npm run test:fermentation:production`. The smoke accepts no external target or arguments. It seeds a newly allocated temporary SQLite database, starts only its own `next start` on loopback **3192**, and fails if it cannot bind; it does not attach to an existing listener. After source restart/replay, the stopped source is imaged with `VACUUM INTO` under a separate temporary directory; a fresh process with the same synthetic application configuration verifies that image without reseeding or migrating it. Normal exit cleans up both owned directories. See [actual results](../verification/fermentation-observations.md).

For interactive QA, after the build run `env -u DATABASE_URI -u CONFIRM_DATABASE_URI FER_BROWSER=1 npm run test:fermentation:production`. Wait for `BROWSER_READY` with current/pinned URLs, `ownerPid` and `credentialFile`. Log in at `/recipes` as `baker@example.invalid`; `other@example.invalid`, `administrator@example.invalid` and `editor@example.invalid` are separate test sessions. Use the generated password directly from the mode-0600 file in a private local session; do not print it or include it in commands, logs or artifacts. The hold serves the restored clone **after** the automated restore checks, so interactive edits are disposable and not covered by that receipt. Send SIGINT or SIGTERM to `ownerPid` to clean up. Release port 3192 before starting another run.

## Actual-use boundary

Before actual accounts or data, the release owner must confirm deployment roles, access/recovery evidence and enforced checks; the controller must approve purpose, legal basis, minimization, recipients, retention and deletion/anonymization including backups (P0). Collect bake-only images, not people or identifiable material; metadata stripping does not remove identifiers in pixels. Real production observations also need the P1 recovery and manual fallback trial. Any proposed HACCP, quality-control reliance or camera monitoring needs the applicable P2 procedure and approval. See [engineering assurance](../engineering-assurance.md#ass-risk). A local synthetic pass grants none of these approvals.
