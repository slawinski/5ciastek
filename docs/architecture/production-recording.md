# Synthetic production recording

The first activity-only slice of [TASK-OBS-001](../projects/production-recording.md#task-obs-001) implements a bounded [EVT](../specs/production-records.md) stream under [DEC-002](../decisions.md#dec-002). It is not a real-data deployment path.

## Runtime boundary

- `/production-records?site=<site>` lists granted batches; `/production-records/<site>/<batch>` opens a card. Shared login establishes identity only. The recorder requires the confirmed, locally owned, private synthetic SQLite file and a server-assigned site/batch grant. A granted baker can operate; a granted administrator can view but cannot record. Editors, anonymous users and accounts outside the relevant grant cannot obtain recorder data. Neither collection exposes generic persistence access.
- A write uses one dedicated SQLite `BEGIN IMMEDIATE` transaction for current authorization, applicable receipt lookup, validation and the append. A site has contiguous event positions; a batch has its own revision. The database serializes writers even across sites, but only the affected batch revision determines staleness. The receipt is returned after commit; the same authorized actor/site/key and content returns the original receipt before checking current revision. Creation preserves the exact publication and scaled plan, not the latest recipe.
- Reads project complete committed commands in a single scoped snapshot. The server owns the read point; it is not a public cursor. The timer displays elapsed time from the confirmed start without writing. Declared anonymous labor is not attendance or allocated cost. `Brak danych` means the slice has no observation for that field, not zero; starting `Wypiek` does not establish oven use.

## Safe local reproduction

From the repository root with the project's Node version and installed dependencies, build first with an explicit disposable build target, then run the scoped smoke without any caller database, grant or password override:

```sh
(
  set -eu
  scratch=$(mktemp -d "${TMPDIR:-/tmp}/obs-build.XXXXXXXX")
  trap 'rm -rf -- "$scratch"' EXIT
  DATABASE_URI="file://$scratch/build.db" CONFIRM_DATABASE_URI="file://$scratch/build.db" \
    PAYLOAD_SECRET=$(openssl rand -hex 32) NEXT_TELEMETRY_DISABLED=1 npm run build
)
npm run test:production-records:production
```

The smoke migrates its own fresh OS-temp file, seeds synthetic accounts and a publication, and starts the build on a dynamically selected loopback port. It refuses target/grant overrides and does not reset or select an existing database. The harness stops and removes its owned processes and files on exit. An IPC-only fixture process stages the first transition event using the same service and adapter; the harness kills that process before commit. No application route or runtime flag injects faults. A separate loopback relay drops a built action reply after independent SQL readback. The restored server gets a different confirmed file created from an integrity-checked backup; a same-file restart is measured separately.

## When confirmation is unavailable

Treat the action as **unconfirmed**, not rejected, committed or safe to repeat as a new intent. Wait for availability and refresh the authorized card to reconcile complete history. If the original in-page attempt is retained and still needs retrying, use **Ponów to samo polecenie**, preserving its exact key, time, body and expected revision. After a reload, first read confirmed history; do not make a substitute command while delivery remains ambiguous. If access is lost, stop; use the grant owner for access recovery rather than inspecting generic storage. The drill does not define a shop-floor fallback or approve incident handling on real accounts/data.

See [executed verification and open gaps](../verification/production-recording.md). Corrections, actual quantities/transfers, resource occupancy, full observation context, live map integration and P0/P1/applicable P2 approvals are outside this receipt.
