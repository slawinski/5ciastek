# Manual B2B orders: implementation and operations

Scope: [TASK-B2B-001](../projects/b2b-orders.md#task-b2b-001), governed by [B2B](../specs/b2b-orders.md). This increment ends at explicit confirmation and frozen readback, not fulfillment or actual-data approval. See [source-qualified evidence](../verification/b2b-orders.md).

## Input and lifecycle boundaries

The administrator uses `/b2b-orders` and `/b2b-orders/[orderKey]` with the shared application session. Form, email and manual-source intake use typed fields; an email excerpt is manually transcribed, minimized and rendered as escaped text. There is no mailbox connection, AI extraction or HTML execution.

- Saving accepts bounded incomplete commercial fields; verification, not save, validates customer/contact, delivery instructions, agreement and requested lines. Blank price/MOQ is not zero or a recipe-derived default.
- Supported agreement interpretations are explicitly selected **closed validity bounds at the delivery deadline** and **per-SKU/order MOQ**. Other/missing interpretations block commercial verification. Requested SKU, quantity and unit price remain separate from the selected contract row; publication mapping is explicit, never inferred from optional recipe code.
- Deadlines require local datetime with seconds, IANA zone and matching offset, including DST consistency. Pieces are integers; g/kg support exact 0.001 g increments. Piece/mass conversion requires sourced saleable grams per piece, not recipe dough mass.
- PLN unit prices use at most two decimal places and integer-grosz/rational comparison with explicit net/gross basis. There is no VAT conversion, payable invoice total, inferred rounding policy or universal delivery cutoff.
- Manual WRK/OPT/STK evidence records source/version, checked time, validity and order/mix scope. Missing, failed, unverified, stale and known-zero inputs differ. A sourced residual is a scoped bound already accounting for commitments, not a reservation or solver allocation. Confirmation retains missing/limited qualifications, a reason and required acknowledgments; all-supported means manually checked, not automatically feasible.

## Persistence and trust boundary

[`service.ts`](../../src/features/b2b-orders/service.ts) appends schema-versioned `b2b-order-revisions`, `b2b-order-verifications` and `b2b-order-confirmations`. Bodies preserve raw input, publication evidence, normalized results, digests and human decisions; actor and recording time are server-owned. Failed commercial verification is historical evidence, not confirmation. A changed draft requires new verification. One unique confirmation per order is terminal here; amendments/cancellations belong to TASK-B2B-002.

Every action authenticates the current session; read/save/verify/confirm separately require administrator authority. Direct collection writes, including administrator REST/Admin writes, are denied; GraphQL is disabled. Immutable hooks also protect access-bypassing Local API writes. [`access.ts`](../../src/features/b2b-orders/access.ts) uses a private **WeakMap keyed by request identity and bound actor**, plus a live adapter session—not the plan's proposed Symbol/context semantics. Commands and coherent detail reads use the existing real SQLite transaction adapter; no successful command result is returned before commit.

Each command kind has actor/request-key uniqueness and a fingerprint of its normalized content, expected bases and actor. Authorized exact replay returns the original receipt before current-head/source checks; altered content conflicts. Database uniqueness and expected bases protect concurrent transitions. Known intake identity is the operator-entered `(namespace, customerReference, orderReference)` tuple, immutable across revisions. Assign an internal reference when no external one exists and explicitly choose new versus existing intake. This is **not** automatic cross-channel matching under [DEC-004](../decisions.md#dec-004).

[`read.ts`](../../src/features/b2b-orders/read.ts) pages metadata by 20 and loads selected bodies. `?revision=<record-id>&verification=<record-id>` pins read-only evidence; a verification-only selection pins its own revision. Foreign-order/mismatched IDs are rejected. Historical values use frozen bodies, not current contacts, agreement or recipe lookups. Publication retrieval failure differs from a successful empty result and never manufactures options. Confirmation re-evaluates capacity expiry; newly unacknowledged qualifications reject without a receipt and require a refreshed, deliberate decision.

## Verification and outage operations

Use the repository Node version and manifest commands. After `npm run build`, `npm run test:b2b:production` runs [`scripts/b2b-orders-smoke.ts`](../../scripts/b2b-orders-smoke.ts) on its own disposable SQLite database and loopback port 3194. It does not rebuild. `B2B_BROWSER=1 npm run test:b2b:production` additionally holds the built server for browser work and prints a local mode-0600 credential-file path and owner PID. Keep credentials private. Signal that **owning smoke process** with SIGTERM/SIGINT, not an arbitrary listener: it stops the writer, captures final browser changes, verifies a separate restored file in a fresh process, then removes only its owned temporary directory. Require the final restore PASS line before claiming that check passed.

If save/verify/confirm times out or returns unconfirmed persistence, **no receipt means no confirmed success**. Retain the exact pending command/key; reconcile through the same-key replay and order history before manually recreating work. Do not generate a fresh retry key, blindly re-import, infer capacity or reduce existing commitments. A known stale-base conflict requires explicit reload; a known qualification conflict requires reviewing the refreshed scope and a new informed intent.

Migration `20261203_200444_b2b_orders` is additive. Follow the [guarded migration/backup procedure](mvp-zero.md); name the exact target and separately verified backup before upgrading an existing database. Recovery tests populate pre-B2B REC/PLN/INV/OPS/WRK history and compare exact rows/relations after upgrade and separate-process restore. Operational rollback restores a verified backup with compatible code; down migration is a disposable-copy test, **not** permission to drop real order evidence. No RPO/RTO has been approved here.

## Actual-input release gate (R9)

Contacts/excerpts can be personal data; contracts and order history are commercially sensitive. Immutable technical history is not permission for indefinite retention. Before actual accounts/customer data, the controller/deployment owner, B2B agreement approver and privacy/legal reviewer must be identified and approve:

- each field's purpose, necessity, legal basis and minimization, especially selected correspondence;
- recipients/processors and administrator access, including infrastructure and backups;
- retention and authorized removal/restriction across immutable history, actor links and backup copies, plus rights-request handling;
- actual agreement interpretations, unit conversions and capacity-source provenance/validity;
- operational handover, outage reconciliation, backup/restore ownership and approved recovery objectives.

These people and approvals are **not yet identified/recorded**. [Assurance P0 and R9](../engineering-assurance.md#ass-release-evidence) remain external release gates; synthetic tests and prior CI do not satisfy them. No production events, stock movements, workforce publication, PLN handoff, invoice/export or fulfillment lifecycle are implemented by this increment; DEC-005 remains open at its dependent boundary.
