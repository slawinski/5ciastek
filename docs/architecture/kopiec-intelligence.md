# Kopiec Intelligence — Kopczyk foundation

[AST contract](../specs/owner-assistant.md#ast-req-010) · [Delivery task](../projects/owner-assistant.md#task-ast-006)

## Runtime and data boundaries

- The dynamic `/kopiec-intelligence` page checks the existing Payload session and administrator role. Each action authenticates again and must match the owner session that opened the page. The workspace unmounts when hidden, revalidates on return and focus, and discards late results from before that check. Unsaved fields are not kept across revalidation. Private records load through POST actions, not the page payload, a query cache or browser storage. Navigation does not prefetch the workspace. Scenario launch includes only scenario key, revision ID and run ID. Forms post; question, sources, reasons and draft fields never become URL parameters. Application errors return fixed categories without logging inputs or storage exceptions.
- The U1 collection keeps immutable evidence and draft bodies and separate append-only review/withdrawal events. Owner-scoped reads and retries require server-issued context; generic collection access does not have that authority. Withdrawal wins over review. It hides source content on current reads; it does not physically erase it. Accounts with retained Intelligence records cannot be deleted through normal account deletion. A draft stores the reviewed citation IDs rather than copying source text.
- U2 ranks approved title/claim matches locally. Source URLs are displayed as text, with no fetch, external provider or instruction execution. The scenario workspace links the report it is actually showing, including when a newer revision has been saved in the form. U2 validates revision/run identity and stored output through SCN; the UI presents the qualified ECO result and does not compute a new value.
- Reopening a draft fetches current evidence and the exact run again. Withdrawn citations become unavailable markers; the inbox is refreshed, too. Citation validation and the draft insert share a SQLite write transaction, so a withdrawal cannot commit between them. A new save with stale citation IDs is rejected by U2, and the UI requires another search. Writing a draft does not write to SCN/ECO or operations.

## Verification and reproduction

From the worktree, use the repository Node version and installed manifest dependencies. The integration test creates and removes its own temporary SQLite database; it applies the migrations and separately checks upgrade with existing scenario history.

```sh
npx --yes --package=node@24.22.3 -c 'npm test -- src/features/kopiec-intelligence/analysis.test.ts src/features/kopiec-intelligence/IntelligenceWorkspace.test.tsx src/tests/navigation-modal.test.tsx'
npx --yes --package=node@24.22.3 -c 'NODE_ENV=test ./node_modules/.bin/tsx --test src/tests/kopiec-intelligence.integration.test.ts'
```

For host-owned authenticated browser verification, build using explicit disposable credentials and SQLite settings. Use the existing [scenario browser hold](investment-scenarios.md#verification-commands) for its synthetic owner, published recipes and independently seeded MVP-2 runs. On the running loopback instance:

1. Before login, visit `/kopiec-intelligence` and check that shared sign-in preserves the destination and returns no private fields or source text. Sign in with an administrator account and open Intelligence.
2. With the keyboard, add an authorized synthetic oven excerpt with a unique locator and an applicability caveat. Retry identically; check that it has one inbox record. Search an exact claim word before and after approval. Check abstention, original locator and caveat, then add and reject a matching second source. Review the audit reasons and confirm the rejected source is not cited.
3. Open `/investment-scenarios/mvp-two-0`, select version 1 (the hold also seeds a newer revision), then open the link beside its saved report. Confirm the revision and run in the link are those of that report and the review shows `60.00` months on the stored basis. For `/investment-scenarios/mvp-two-1`, check missing rent and no numeric payback. Mismatch the pin using the two scenarios' IDs and confirm unavailable rather than a substituted run.
4. Search the approved claim, write a hypothesis and measurement plan, save and reopen the draft. In another tab for the same owner, withdraw the source. When returning, confirm the prior search is cleared, then reopen the draft and confirm only the unavailable marker remains. Retry the original capture and confirm it stays withdrawn. Switch accounts in the same browser and verify the old workspace clears on return. Check the second owner cannot see the first owner's records or reopen its draft; confirm generic API denial and compare scenario and operational records before and after.
5. At a narrow mobile viewport, check labels, focus, enter/submit behavior, and no horizontal scrolling. Check that the only private data requests are authenticated POST actions with no reusable cache, and that URL/history and server errors do not carry submitted text. Keep credentials and synthetic source contents out of shared captures.

### Observed local results (2026-12-07)

- Baseline at `f8a276f`: 2 analysis tests and 8 disposable-database checks passed. After wiring the UI: 6 tests across analysis, the workspace and navigation, plus 8 disposable-database checks passed. Workspace tests use action doubles; the database suite runs the actual services and verifies the stored `60.00`-month result, missing rent, stale citation rejection and owner isolation.
- With Node `24.22.3`, lint, typecheck, 634 unit/component tests across 94 files, 51 integration checks, the security scan (0 reported vulnerabilities), the production build and `git diff --check` passed.
- The built scenario smoke seeded a disposable SQLite database on loopback port 3198. Isolated browser sessions verified anonymous denial, recipe login and navigation, owner separation, keyboard capture and duplicate retry, approval/rejection, literal text and approved-only search, draft save/reopen, stale save rejection after withdrawal in another tab, the unavailable citation on reopen, and abstention. The authenticated page returned `private, no-store` cache directives, generic collection GET returned `403`, and the 390 px viewport had no horizontal overflow.
- Launching from the historical report despite a newer revision showed the pinned `60.00` months; the missing-rent report showed no finite value, and a mismatched pin stayed unavailable. These are synthetic checks, not actual-data release evidence.
- After review fixes, 635 unit/component tests passed with `--maxWorkers=4` and 54 integration checks passed. Lint, typecheck, security and the production build passed. The focused checks cover withdrawal ordering during draft creation, account deletion with retained evidence, and stale browser responses. A second built-browser pass switched owners in the same browser and checked that the old workspace cleared and the second owner's workspace loaded empty at 390 px.

## Actual-data gate

Follow the [engineering assurance policy](../engineering-assurance.md) before actual accounts or data. Confirm rights to retain excerpts and agreements for access and handling. Define and test retention, purge and backup/restore handling for sources, audit reasons and human draft text, including withdrawn material. Back up before upgrade and verify restore separately; do not run destructive migration rollback on live data. The manual local foundation does not complete Phase 1 or authorize disclosure to a provider. Follow-up work and proof are tracked in [AST](../projects/owner-assistant.md#task-ast-007).
