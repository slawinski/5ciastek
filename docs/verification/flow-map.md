# Flow map — initial source-qualified evidence

This record covers synthetic [TASK-MAP-001](../projects/flow-map.md#task-map-001), not actual production facts, LIVE or persistent historical REPLAY. Task delivery state lives only in that task section. [Architecture and repeatable commands](../architecture/flow-map.md) describe isolation, browser hold and independent readback.

## Source and environment

- Date: 2026-12-05; macOS; Node **v24.22.3**, explicitly selected with `/Users/psla/.npm/_npx/010ee680b2e968d8/node_modules/node/bin` at the front of PATH. No install or rebuild was performed by this worker.
- Owner baseline: PR #61 merged as `2ba361e`; supplied U1–U6 commits: `6356096`, `ee7838a`, `ac38ada`, `ffc429c`, `ac7d1a1`, `3313fbd`. Worker observed HEAD `3313fbda58d03fc72080a68b2b8c2504a7b0a43f` on `feat/deterministic-flow-map`; U7 additions remain uncommitted for host review.
- Caller reported a successful **current U6** production build before this worker's smoke, plus full unit/component **447 tests / 71 files**, lint and type checking. These are supplied host results, not worker reruns or independent review receipts. Lockfile install/security/full integration/other production smokes and CI results still require host receipts for the final delivery record.
- Existing build: `KNEQspRkrJqvsOTzqud5G`; `.next/BUILD_ID` mtime **2026-12-05T17:14:00.769Z**. Worker did not alter U1–U6 runtime code. At smoke observation, tracked runtime-scope diff was 489 bytes (manifest command addition); untracked `src` paths were the U7 integration test/helper. Diff digest was `1110516fc583e2491b205776d855fa60661d6bbd9de1a408457c1a24d8326714`. This qualifies the supplied build, not a clean-tree or cryptographic freshness claim. No automatic provenance redesign was added.
- Actual ordering: caller build (supplied) → worker observed build/source metadata → owned loopback Next child → worker HTTP checks → child shutdown → independent SQLite readback. The hold-lifecycle run observed metadata at **2026-12-05T17:21:24.189Z**; final normal smoke rerun at **2026-12-05T17:24:34.431Z** passed on the same build. U7 tests/docs/harness are not claims of a later application rebuild.

## Executed worker checks

| Check | Actual result / scope |
|---|---|
| Proof-first integration/harness negatives | Initial run failed because the helper/script did not exist. Three independently selected tests then failed: missing baseline helper, missing occupied-port diagnostic, missing build diagnostic. Before readiness-helper implementation, the fourth test failed with `waitForMapReady is not a function`. These are red-before-addition observations, not regressions in U1–U6. |
| `NODE_ENV=test node --import tsx --test src/tests/flow-map-isolation.integration.test.ts` | **4 passed, 0 failed/skipped** after implementation. Migrated isolated SQLite, seeded nonempty protected users/ingredients/private recipe/publication, round-tripped/projected A/B/C/D, rejected changed versions, checked full business-row baseline and schema registry plus separate-process readback. Receipt permissions were 0600; checker characterization rejected an intentionally changed recipe row with unchanged row count. All existing domain receipt/revision tables were explicitly included. Occupied 3193 received **zero connections**. Missing build failed before startup/migration; an owned child exiting 17 was rejected by the same readiness helper used by the smoke. No build is required by these tests. |
| Source boundary checks in integration | Current page/workspace/file adapter have no Payload/fetch/server-action/admission imports; Payload config has no MAP registration. Source inspection is structural test evidence, **not** production GET authorization or browser-network proof. |
| `npx vitest run src/features/flow-map` | **117 tests / 14 files passed**; existing U1–U6 tests unchanged. These include strict input/history, deterministic fixtures, independent projection oracles, playback/speed, geometry, SVG/list/overlay and workspace handler/file cases. |
| Focused ESLint on the three U7 TS files | Passed. |
| `npm run typecheck` | First failed on inferred `NODE_ENV: string` in new harness/test environments; explicit `NodeJS.ProcessEnv` annotations fixed it. Rerun passed. |
| `npm run test:map:production` | First failed on the harness's incorrect expected button text `Uruchom`; actual UI is `Odtwarzaj`. Corrected only the harness expectation. Rerun **passed**: anonymous SSR/source/version/control shell, **15 local JS/CSS assets HTTP 200**, anonymous protected REST denial/empty visibility and no protected recipe marker leak; stopped child then separate-process business baseline equality. |
| `MAP_BROWSER=1` lifecycle, parent sends SIGTERM at `BROWSER_READY` | **Passed**, same built route/assets/denials; owner stopped its server, separate checker passed, final PASS and exit 0. No user/browser interactions occurred in this lifecycle check; it only proves hold/termination/readback wiring. Temp directory/receipt removed. |
| Build, install, full suite, security, full integration, prior feature smokes | Not rerun by this bounded worker. Supplied host checks above must not be relabeled worker results. |
| CI, independent review, required-check enforcement | Pending host evidence; workflow addition alone proves none of them. |

The snapshot covers **full rows**, not only counts, for all non-Payload-infrastructure business tables, including existing domain receipt/revision relations. Users, ingredient, recipe and publication are explicitly nonempty. Other domain receipt tables may be empty but are included and must stay byte-equivalent under canonical row serialization. No invented persistent EVT tables, collections or migrations. Receipt digests/auth fields are private OS-temp data, not shared artifacts. HTTP protection checks are GET-only and make no claim about exercising protected write paths.

## Canonical acceptance results

“Automated pass; browser pending” means the named module/component proof ran, not that the whole acceptance criterion or task is complete. Test paths below are under `src/features/flow-map/` unless otherwise qualified. Shared semantics remain owned by EVT/PRC/STK/ECO; fixture tests do not establish actual quantities, occupancy or economics.

| Canonical AC | REQ binding | Current evidence and remaining boundary |
|---|---|---|
| MAP-AC-001 | MAP-REQ-001/003 | Automated pass: `fixtures`, `fixture-json`, workspace round-trip and U7 isolated nonempty baseline/readback. Actual built-browser download/re-upload and post-interaction baseline still pending. |
| MAP-AC-002 | MAP-REQ-002/011 | Automated pass: `clock`, `playbackMachine`, workspace controls; one tied event, pause/restart and 1×/60× invariant outcomes. HTTP SYMULACJA shell passed. Built controls pending. |
| MAP-AC-003 | MAP-REQ-003/016 | Automated pass: independent manual/simulation prefix ledgers and shared 30 → 15+15 allocation in `projection.test.ts`; missing allocation remains unreconciled. UI inspection pending; no manual recorder or exact business-cost claim. |
| MAP-AC-004 | MAP-REQ-004 | Automated pass: A/B/C/D fixtures/projection, B 12+12 against 20 with waiting/missing constraints, C 20 = 19.5 + 0.5 kg, D passive phase/staffing gap. Built scenario flow pending. |
| MAP-AC-005 | MAP-REQ-005/006 | Automated pass: deterministic required roots/join/branches/zones, two batches and stable geometry. Real screen readability pending. LIVE same-topology consumption not exercised. |
| MAP-AC-006 | MAP-REQ-006/009 | Automated pass: geometry/viewport/workspace template invariance and nonediting zoom/pan/fit. Built pointer/keyboard inspection pending. |
| MAP-AC-007 | MAP-REQ-007/009 | Automated pass: projection/selector/list/workspace batch independence, filters/details/path and known-vs-missing quantities. Built exploration pending. |
| MAP-AC-008 | MAP-REQ-008 | Automated pass: projection/overlay, explicit transfer/loss cues only, passive four-hour gap has no cues and missing measurement window has no inferred rate. Built motion inspection pending. |
| MAP-AC-009 | MAP-REQ-010 | Automated component evidence for named controls, pointer viewport, equivalent list and reduced-motion behavior; **real keyboard/focus, phone/tablet/desktop/200% checks pending**. No broad accessibility certification. |
| MAP-AC-010 | MAP-REQ-011/012 | Synthetic provenance/time separation automated; built HTTP labels passed. Built source/time inspection pending. Actual LIVE adapter freshness/read-at-12:00 clause **excluded/not exercised**, not passed by local read confirmation. |
| MAP-AC-011 | MAP-REQ-012/013 | **Excluded/not exercised**: actual-source failures/staleness/reconnection are TASK-MAP-002, not synthetic pause/restart. |
| MAP-AC-012 | MAP-REQ-013/015 | **Excluded/not exercised** for LIVE occupancy/corrections. Synthetic projection tests distinguish activity from explicit transfer/reservation; that is not proof of an actual EVT source. |
| MAP-AC-013 | MAP-REQ-014/016 | Automated pass: scoped list/totals and projection separate mass/pieces/WIP, declared workers vs unique people, missing allocation vs exact cost. Built clarity/privacy inspection pending. |
| MAP-AC-014 | MAP-REQ-015 | **Excluded/not exercised**: actual approved-plan delay/occupancy comparison is not present. Synthetic qualifications/filter scope tests do not establish an operational dashboard. |
| MAP-AC-015 | MAP-REQ-017 | Synthetic boundary: U7 business baseline and actual HTTP anonymous existing protected API denial/empty visibility passed. MAP has no protected-source adapter; source-denial/empty/error and WorkSession authorization clauses **excluded/not exercised**, not passed by a public simulation. |
| MAP-AC-016 | MAP-REQ-018 | **Excluded/not exercised**: persistent historical REPLAY belongs to TASK-MAP-003. Explicit local JSON recovery is not that feature. |

## Browser matrix

Host browser checks ran on macOS Chromium against owned Next production servers on loopback 3193. The first run (`09dbcc0`) found that pointer focus could move a node between press and release; commit `ce9a39b` added pointer-origin focus handling and ten focused regressions. Click selection passed on the rebuilt route. The release rehearsal built `16480bb` before starting its server (build `OlDa6IJS4CbDVOWLpb8f1`, 2026-12-06T18:15:13Z), after two behavior-preserving simplifications. Earlier interactions below are attributed to their actual runs.

| Surface | Required host action / receipt | Result |
|---|---|---|
| Desktop 1440×1000 | B/seed 7, step/play/pause, both templates, filter, batch path, zoom/pan/fit | Exercised on first built run: prefix 0→1→2, waiting at 4/14, 24 pieces at 14/14; stable geometry under filtering and no replay reset on template change. |
| Phone 390×844 | Complete A; download/re-upload; no document overflow | Release build passed: 58 events before and after the actual file round-trip, 40 pieces, one 30-person-minute pool split 15+15. Emulated touch pan and vertical scroll were checked separately in the isolated component probe. |
| Tablet 768×1024 | B waiting and C waste; both templates/list; CSS zoom 200% | Release build passed: B shows resource busy; C pointer selection opens 0.5 kg waste after changing template, and shop retains 19.5 kg. |
| Desktop, keyboard, CSS zoom 200% | Details activation and focus return | Release build passed Enter/Escape and focus return on the shop node; earlier built run exercised Space and keyboard path/viewport controls. No screen-reader certification. |
| Reduced motion + motion-off | D passive phase and staffing gap | Pointer-fix build showed D waiting while passive work continued with motion disabled; browser virtual time advanced to 120 min. The full four-hour no-cue and static transfer behavior are automated component proofs. |
| Import/error/network | Download/re-upload equality; malformed candidates preserve prior run | B replayed to identical totals; invalid version, unit and reference retained 14/14 and showed path errors. A round-trip passed on the release build. Browser network inspection found no API request or upload in the MAP flow; final browser console showed zero errors. |
| Post-browser independent DB readback | SIGTERM owner → shutdown → independent checker | Release run passed; `map-browser-release.log` confirms unchanged nonempty protected baseline after actual browser actions. |

## Remaining release boundaries

Host checks: 447 full unit/component tests before the pointer regressions, 27 integration tests with zero skips, 13 focused map component tests after the pointer fix and 151 focused tests after simplification. Lint, typecheck, production build and owned HTTP smoke passed. The minimatch tooling advisory was repaired by updating the lockfile from 11.0.9 to 11.0.10; clean install and security audit passed with zero reported vulnerabilities afterward.

A single independent review covered the committed branch and both simplifications. Its browser-evidence finding is addressed by the receipts above. It flagged whitespace-only imported labels, a defensive projection assertion, and bounded replay cost; these are recorded for consideration with the PR. The PR supplies published-head CI. The [assurance evidence policy](../engineering-assurance.md#ass-release-evidence) still applies. No actual-account/data approval, new legal purpose, operational handover, food-safety claim or ROI is supplied. DEC-002 remains open.
