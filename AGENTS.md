# ShopLedger

## Stack

- Node.js with CommonJS, Express 4, and `body-parser` for JSON request bodies.
- Static HTML, CSS, and browser JavaScript in `public/`, served by `server.js`.
- Local JSON persistence in `data/db.json`.

## Module map

- `routes/customers.js` lists customers and recent khata settlements and records new settlements.
- `routes/orders.js` lists, retrieves, creates, and cancels orders under `/api`.
- `routes/products.js` lists and filters products and exposes active coupons.
- `routes/reports.js` serves the dashboard, GST reconciliation, cart pricing preview, and admin export.
- `lib/coupons.js` normalizes and validates coupon codes, calculates discounts, and lists active coupons.
- `lib/dates.js` formats dates, normalizes date strings, and derives fiscal-year labels.
- `lib/inventory.js` looks up products, checks and summarizes sellable stock, deducts stock, and releases reservations.
- `lib/invoice.js` computes invoice figures and renders printable HTML for `/orders/:id/invoice`.
- `lib/ledger.js` tracks customer khata balances, order debits, reversals, and settlements.
- `lib/orders.js` creates, finds, filters, and cancels order records.
- `lib/pricing.js` computes billing totals with proportional coupon discounts and per-item GST.
- `lib/reports.js` builds dashboard summaries and compares invoice figures with recorded order figures.
- `lib/store.js` reads and writes the JSON database and appends audit entries.
- `lib/tax.js` resolves GST rates and splits GST into CGST and SGST.

## Commands

- Start the app with `npm start`. The default port is 3000 and `PORT` overrides it.
- Run tests with `node --test`. It currently discovers zero tests.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the modules the ticket is about.
3. Use in-memory data for tests. Tests must never read or write `data/db.json`.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

Invoice total and GST breakdown do not match what the customer was billed.
Change `lib/invoice.js`. Change `lib/tax.js` only if truly needed.
