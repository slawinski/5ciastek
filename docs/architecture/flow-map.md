# Synthetic flow map

## Authority and boundary

Public `/flow-map` implements the bounded synthetic [TASK-MAP-001](../projects/flow-map.md#task-map-001), not an operational production dashboard. [MAP](../specs/flow-map-demo.md) owns presentation; EVT/PRC/STK/ECO retain their domain rules. The [implementation plan](../plans/2026-12-04-1446-feat-deterministic-flow-map-plan.md) records R1–R9 and KTD1–KTD7. See [source-qualified evidence](../verification/flow-map.md) for what has actually run.

No account is needed. The thin server page delegates to `FlowMapWorkspace` in the existing application shell. Neither route nor workspace imports Payload, reads protected recipes, calls a server action, uploads files or admits fixtures to a collection. The navigation label is “Mapa procesu — demo”. All fixture identities use `sim:map:` and source `simulation`; provenance is persistently labeled **SYMULACJA**. Do not import actual business or personal records.

## Data flow

1. `fixtures.ts` materializes versioned A/B/C/D events from a uint32 seed, or the browser reads an explicit local JSON file.
2. `schema.ts` / `validation.ts` enforce the [fixture-v1 format](../formats/flow-map-fixture-v1.md), reference/history checks and bounded input before replacement. Unsupported corrections are rejected, not partially applied.
3. `playbackMachine.ts` / `clock.ts` own ordered prefixes, virtual time, ready/playing/paused/ended lifecycle, 1×/60× and cancellation. A step consumes one event even at tied timestamps. A passive tail can advance time without fabricating events.
4. `projection.ts` reconstructs facts; `selectors.ts` scopes the same projection for map, list, details, history and totals. Explicit transfer/loss facts alone authorize movement cues. Missing quantities, capacity, measurement window or allocation remain qualified, not zero. Anonymous staffing is not unique attendance.
5. `geometry.ts` consumes topology/version/template only. Native SVG and native HTML controls share fixed `rows-v1` / `columns-v1` geometry. Viewport zoom/pan/fit and filters cannot edit production facts. `TransferOverlay` owns decorative timing separately.

The import trust boundary is local UTF-8 JSON: 1 MiB, depth 16, 64 nodes, 128 edges, 16 batches, 5000 events and a 31-day interval. Strict versions/objects, synthetic IDs, chronological sequence, safe values and valid histories are required. No code evaluation or HTML rendering of imported labels. Failed reads leave the prior run paused and recoverable; generation tokens prevent stale reads replacing newer choices.

Export includes the entire materialized event history, raw quantity units and selected template. Reopening starts at the fixed beginning, not a saved playback cursor. Seed metadata never regenerates an imported event array. Local JSON round-trip is the recovery mechanism; there are **no MAP collections, migrations, persistent EVT tables, retention changes, localStorage autosave or feature backup workflow**. DEC-002 remains open for persistent stream order/concurrency/replay. Accepted DEC-001 precision is reused, not broadened. LIVE and persistent REPLAY belong to TASK-MAP-002/003; no actual-use or business ROI conclusion follows from this demonstration.

## Verification commands

Use the repository's Node 24 and installed lockfile dependencies. The integration suite needs no `.next` build:

```sh
NODE_ENV=test node --import tsx --test src/tests/flow-map-isolation.integration.test.ts
npx vitest run src/features/flow-map
```

The caller must first build current runtime sources using the normal explicit build environment. The smoke **does not build**, assert clean-tree freshness, repair B2B provenance or attach to a running service:

```sh
npm run test:map:production
MAP_BROWSER=1 npm run test:map:production
```

Port 3193 must be unused. The harness binds loopback before creating/migrating its target, releases that reservation immediately before starting its own Next child, then requires readiness from that child and checks its lifecycle before requests. An intervening port occupant makes startup fail, not trigger HTTP fallback. Missing build, startup failure and occupied-port cases fail closed. HTTP proves SSR labels/version/control shell, local JS/CSS delivery and anonymous protected API denial/empty visibility only; it cannot establish client interactions or browser network behavior.

Each run creates only `5ciastek-map-smoke-*` under OS temp, generates `PAYLOAD_SECRET`, names and confirms its own disposable SQLite target, and runs existing migrations. It seeds a synthetic administrator, ingredient, private recipe and immutable publication through the existing protected domain path. No credentials or contact bodies are printed. It seals a mode-0600 `baseline.json` containing the table/schema registry and exact canonical full-row hashes/counts for every non-`payload_*`/non-`sqlite_*` table, including users, recipe children/history, all existing domain revision/receipt tables and empty tables. Auth columns are covered by the private digest, never logged. Payload infrastructure rows are excluded because they may legitimately change; the table registry is still checked. This is not a zero-table-count-only baseline or a new persistent event registry.

### Browser hold and independent readback

`MAP_BROWSER=1` prints `BROWSER_READY http://127.0.0.1:3193/flow-map ownerPid=<pid> serverPid=<pid> baselineReceipt=<temp-path>`. No login is needed. Keep that command running while the host executes and records the [browser matrix](../verification/flow-map.md#browser-matrix). Capture only bounded synthetic screen/network/console evidence, never the private receipt or environment.

After browser work, send `kill -TERM <ownerPid>` (the printed harness PID, **not** npm's wrapper or the Next PID). The owner stops/waits for its Next child, starts a **fresh separate process** to read the SQLite baseline independently, prints the final PASS only after equality succeeds, and removes only its created temp directory. A failed check exits nonzero and is not browser success. SIGINT follows the same path. Do not use SIGKILL for normal completion: it bypasses cleanup/readback. No process is intentionally left running by the normal smoke.

For an additional read-only check while the hold is alive, derive the DB path from the printed receipt's directory and run:

```sh
DATABASE_URI="file:<printed-temp-directory>/smoke.db" \
CONFIRM_DATABASE_URI="file:<printed-temp-directory>/smoke.db" \
node --import tsx src/tests/fixtures/flow-map-smoke.ts check
```

This checker needs no secret, login or browser cookie. It reports equality only, not rows or hashes. The authoritative post-browser smoke check still occurs **after** child shutdown; a concurrent check is not a substitute. The receipt is ephemeral and deleted on normal completion, so retain sanitized PASS/build/source metadata and host action evidence, not receipt contents.

The smoke logs HEAD, observed runtime diff digest/size and untracked paths, existing build ID/mtime and observation time. These observations are not a self-verifying build/source receipt: the caller records the actual build → owned server → smoke/browser ordering and rebuilds after runtime changes. CI appends this smoke after its existing build and smoke steps; configuration is not proof of CI execution or merge enforcement.
