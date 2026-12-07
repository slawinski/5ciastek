# FER-001 synthetic verification

Local run on 2026-12-07 in `feat/fermentation-observations`, HEAD `1539233a54a775db27a55e19376240c08cc2d477` plus the uncommitted U5 harness, CI wiring and prose. Application sources were unchanged by U5. Host: Darwin arm64, Node `24.22.3`, npm `11.6.0`, existing workspace dependencies. Build configuration and runtime databases were disposable; the HTTP server bound only loopback `127.0.0.1:3192`. No actual accounts, files or production observations were used.

| Check | Observed result |
|---|---|
| `npm run build` with a generated `PAYLOAD_SECRET` and a temporary `DATABASE_URI` | Passed; built FER list, detail and private image routes. |
| `env -u DATABASE_URI -u CONFIRM_DATABASE_URI npm run test:fermentation:production` | Passed against the build; real login cookies and actions, HTML, Flight and prefetch responses, private JPEG, stale and changed-input conflicts, REST/role denials. Calculator and mock history SSR sentinels remained visible without the FER marker before and after the write flow. |
| Source restart (within smoke) | Deliberately discarded the multipart save response body after receiving headers, stopped/restarted the source server, logged in again and submitted the same photo command and bytes. Recovered the original receipt with one matching revision, one photo and no extra revision. Exact correction replay also returned the original receipt. This models a lost acknowledgment, not a forced crash during commit. |
| Independent restore (within smoke) | Stopped source, made a consistent SQLite image in a separate directory, then started a fresh process on the image without seeding or migration. Fresh sessions reopened exact original/current dossiers; REC pin, actor and occurrence/recording clocks were unchanged. Private JPEG SHA-256 matched the source response and stored digest; role/REST denials and exact photo retry still held, and the foreign key check was empty. |
| Smoke with explicit `DATABASE_URI=file:/not-a-fer-smoke-db.invalid` | Expected exit 1 at the target guard, before migration or startup. |
| `npm run lint`; `npm run typecheck`; `npm run security` | Passed. The security run reported zero npm audit vulnerabilities and a limited pattern scan of tracked paths; this is not an exhaustive audit. |
| `npm test -- src/features/fermentation-observations src/features/fermentation src/features/history` | 32 passed across 4 FER test files; the calculator and mock history checks were HTTP SSR sentinels, not separate focused unit suites. |
| `NODE_ENV=test ./node_modules/.bin/tsx --test src/tests/fermentation-observations.integration.test.ts src/tests/recipes.integration.test.ts` | 11 passed, including SQLite history/rollback, concurrent save and current REC visibility, photo commit/denials and legacy REC migration/publication/access. |
| Browser hold lifecycle (`FER_BROWSER=1` via the same script) | Reached readiness, verified credential permission 0600 without reading/printing its contents, then SIGTERM exited 0 and removed the file. **No browser interaction** in this check. |

## Acceptance evidence and limits

- [FER-AC-001](../specs/fermentation.md#fer-ac-001): HTTP reopened rye flour at `500.000 g` from REC v1 after publishing v2, with sourced `80%` hydration, dated starter feeding and unqualified `20%` inoculum. The HTTP fixture does not reproduce every context field in the canonical example.
- [FER-AC-002](../specs/fermentation.md#fer-ac-002): HTTP pinned/current history includes a 600-minute overnight retard, separate dough and equipment points and an explicit gap without pH. The projection and UI tests cover qualification and timing beyond this one overnight fixture.
- [FER-AC-003](../specs/fermentation.md#fer-ac-003): HTTP shows 600 measured minutes, `1 → 1.8 L` with `0.8 L` delta from the initial litre, an attributed human assessment, and an authenticated normalized image with alternative text. The result revision before assessment remains explicitly unassessed. This is the overnight fixture, not the canonical 240-minute bulk example.
- [FER-AC-007](../specs/fermentation.md#fer-ac-007), permission/history **only**: original 24 °C retained beside the reasoned 25 °C correction, with separated clocks and actor. The owner warmed private URLs before anonymous, invalid-cookie, editor and foreign-baker checks; the administrator could read but not write. The integration suite also exercised fresh REC visibility. No model calibration or historical forecast recomputation is claimed.

## Pending and outside this receipt

- Built Chromium checks: a baker submitted a synthetic proof-stage entry with Enter and saw the current revision advance from 11 to 12. The authorized JPEG decoded and had descriptive alternative text; the pinned revision 10 remained read-only with no forms. The current view had no document overflow at 1440×1000, 390×844, and 768×1024 at 200% CSS zoom with reduced motion. A broader accessibility audit was not performed.
- Independent static review completed. It retained the deployment-image check for the native decoder, list scaling, and reliance on the installed Payload request-identity behavior. SQLite's `NOT NULL` constraints prevent the reviewed required relationships from silently becoming null. Hosted CI and branch protection are separate evidence; the Nixpacks runtime was not exercised.
- Actual-use P0/P1 and applicable P2 approvals, deployment role/privacy/retention decisions, operational RPO/RTO and manual fallback trials remain open. No model, shared EVT stream or HACCP approval was delivered.
