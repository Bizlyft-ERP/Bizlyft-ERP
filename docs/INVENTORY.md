# Bizlyft — Inventory Module

## Stock Overview (`/inventory`)
- Dashboard showing **Total Items**, **Total Stock Units**, and **Low Stock Alerts** as stat cards.
- Items table with columns: Name, SKU, Category, Stock Balance, Min Stock Level, Status.
- Items below `minStockLevel` are flagged with a **Low Stock** badge.

## Stock Movements (`/inventory/movements`)
- Chronological log of all stock movements with Type, Item, Quantity, Reference, and Timestamp columns.
- **Filters**: By movement type (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`) and by item.
- **Manual Adjustment**: Inline form to create `ADJUSTMENT` entries with item, quantity (positive or negative), and reference note.

## Data Models
- **StockMovement**: `type` (`STOCK_IN` | `STOCK_OUT` | `ADJUSTMENT`), `itemId`, `quantity`, `reference`, `referenceId`.
- **StockBalance**: Running total per item (`@@unique([itemId])`), updated on every movement.

## Automatic Stock Movements
Stock movements are auto-created inside the same transaction as voucher saves:
- **Sales Invoice** → `STOCK_OUT` (reduces stock)
- **Sales Return** → `STOCK_IN` (restores stock)
- **GRN / Purchase Invoice** → `STOCK_IN` (increases stock)
- **Purchase Return** → `STOCK_OUT` (reduces stock)
- On **edit** (PATCH): old movements are reversed, new ones created
- On **delete**: movements are reversed, stock balances restored
- Helper: `src/lib/stock-movements.ts` — `createStockMovements()` and `reverseStockMovements()`
- Manual adjustments remain available via `POST /api/inventory/movements`

## APIs
- `GET /api/inventory` — stock balances with low-stock flag
- `GET /api/inventory/movements?type=...&itemId=...` — filtered movement log
- `POST /api/inventory/movements` — create manual adjustment
