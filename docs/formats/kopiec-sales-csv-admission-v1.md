# KoPieC CSV admission v1

This adds an explicit saved-admission boundary to the [unchanged CSVv1 source format](kopiec-sales-csv-v1.md). It is not a POS-specific integration or complete operational balance.

## Preview and confirmation

At `/operational-balances`, file reading, paste, zone selection, mapping and calculation remain browser-local. **Only “Potwierdź przyjęcie” sends CSV, zone, mapping and request identity to the server.** It may save a partial or zero-new-row receipt. The server repeats validation and checks earlier admissions; local preview numbers are never evidence of a committed save.

The saved detail route `/operational-balances/[batchId]` and paginated history show frozen server receipts. Administrators have installation-wide admission/history access; editor, baker and anonymous users have none. This is the existing single-installation role mapping, not a tenant or delegated-source permission model.

## Identity and immutable results

- `(source,lineId)` is global across administrators and sessions. Source aliases must be agreed before actual use, not invented as an actor prefix.
- Identical decoded CSV tuple, publication ID/version and plant zone is a duplicate. Different tuple, publication or zone is a conflict. Case, whitespace and numeric spelling remain exact; quoting representation does not change decoded content.
- Canonical rows are never overwritten. Only valid, new, unique rows increase the receipt's gross-piece/cents totals. Existing-row repeats, whole-file conflicting groups, errors and conflicts remain excluded with explicit reasons.
- A structurally valid all-error/all-duplicate file may create a receipt showing zero new rows. Malformed files, source infrastructure failures and unconfirmed writes do not create a success receipt.
- Frozen fields include source tuple, publication ID/version/name, zone, canonical instant, exact quantities/cents, actor ID and recording time. History does not adopt current recipe names or recompute prices.
- Receipts freeze all attempted record classifications. Raw CSV quoting is not stored; decoded fields and classification are retained. Customer columns remain unsupported, and source free text must not contain customer data.

## Retry and transaction contract

The client retains one immutable command and request key across an ambiguous failure. Repeating the exact command as its original administrator returns the same committed receipt. Reusing the key with a different author, raw CSV, zone or mapping command is a conflict. Command matching is exact, including mapping order; a fresh intentional submission receives a fresh key.

The serialized local-file SQLite transaction covers replay lookup, authorized publication reads, current identity checks, accepted rows and receipt append. Unique indexes protect global source identity and request keys. Success is returned only after COMMIT. Failure rolls back both rows and receipt; failed COMMIT remains unconfirmed. There is no background retry.

Unconfirmed response: keep the input, inspect history or retry without editing the command. Editing starts a different command; global row deduplication still prevents double-counting. Reload discards the browser's pending command, not the server's receipt. Do not equate an older displayed receipt with confirmation of newly edited input.

## Limits and history controls

CSV remains limited to 1 MiB UTF-8 / 5,000 records. Mapping commands are separately limited to 1 MiB encoded JSON / 5,000 entries. The framework action transport cap is 8 MiB to accommodate bounded JSON escaping; application limits still apply and authorization precedes command validation. Existing origin/CSRF checks are unchanged. No new package, event stream or raw CSV logging is introduced.

Collections `sales-admission-rows` and `sales-admission-batches` are append-only, administrator-readable and not directly writable through REST or Local API bypass. Service append authority requires an unforgeable process capability and a real active adapter session; JSON flags or fabricated transaction IDs do not authorize a write. Audit-linked account deletion is blocked, including self/bulk/bypass paths, pending a separately approved retention procedure. No retention period or actual-data approval is implied.

History uses 20 receipts per page. Current receipt readback is a single frozen document, not a reconstruction from mutable source records. Saved sales admission does **not** create stock movements, refunds, physical returns, corrections, net/gross reconciliation or daily/hourly/week completeness. Those remain OPS-001 work.
