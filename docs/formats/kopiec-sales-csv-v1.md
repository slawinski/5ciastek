# KoPieC CSVv1 — gross sale-line

Proposed gross-sale source contract, not a verified POS export. At `/operational-balances`, preview remains local; the later [admission contract](kopiec-sales-csv-admission-v1.md) adds an explicit “Potwierdź przyjęcie” operation that sends CSV to the server and saves a receipt. Preview, mapping and calculation alone do not transmit or persist sales. Do not include customer data. The earlier preview-only delivery remains qualified in its historical plan/evidence.

UTF-8 (optional leading BOM), comma separator, LF or CRLF. Double-quoted fields support commas, newlines and escaped `""`. Headers may be reordered but must occur exactly once; extra columns are rejected. Blank trailing lines are ignored, blank interior records and malformed quotes/column counts reject the whole file. Limit: 1 MiB UTF-8, 5,000 data records including duplicate/error rows. No truncated totals.

Required columns:

| Column | Meaning |
|---|---|
| `source`, `lineId` | Exact, case-sensitive source and sale-line identity; nonblank, max 128 characters each |
| `sourceSku` | Source SKU; explicitly map `(source,sourceSku)` to a published recipe version; never match a similar name |
| `location` | Location identifier, max 128 characters |
| `occurredAt` | `YYYY-MM-DDTHH:mm:ss±HH:mm`; offset must match the separately entered plant IANA zone, including DST |
| `quantity`, `unit` | Positive safe-integer quantity; unit exactly `piece` |
| `unitPricePLN` | Nonnegative gross PLN price, dot decimal, up to 2 decimal places and 14 integer digits |
| `discountPercent` | Explicit 0–100%, dot decimal, up to 2 decimal places; blank is not zero |
| `channel`, `basis` | `retail` or `b2b`; basis exactly `gross` |

Signs, exponent notation and thousands separators are unsupported. Unsupported net quantities, refunds, returns and other units are errors, not guessed gross sales or stock movements. Whole-preview quantities and cents cannot exceed `Number.MAX_SAFE_INTEGER` (9,007,199,254,740,991); an excessive total rejects the entire preview.

An identical decoded tuple under `(source,lineId)` contributes once; later copies are duplicates. Any different tuple under that identity makes **all** its rows conflicts, even when the alternative contains invalid quantities. Quoting/line endings do not change decoded content; case, whitespace and numeric spelling are not silently normalized.

Money uses exact integer cents and percentage basis points: round half-up **once per line**, then sum admitted unique lines. `3 × 20.00` at `10%` gives `54.00 PLN`; `3 × 0.05` at `10%` gives `0.14 PLN`. Totals group location, selected publication and channel. They are gross sales quantities and gross revenue after discount, not net VAT, inventory, demand or weekly completeness.

[Synthetic mixed-quality example](../examples/kopiec-sales-csv-v1.csv). Map P/CH to a publication and enter Europe/Warsaw. P/7 contributes 54 PLN once, P/8 conflicts, P/9 is unsupported net, and P/10 requires a separate SKU mapping.
