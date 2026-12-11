# 53 ERP — Inventory Module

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

## Current Limitations
- Stock movements from sales/purchase vouchers are **not yet wired** — only manual adjustments create inventory entries.
- Future: auto-create `STOCK_OUT` on Sales Invoice save, `STOCK_IN` on GRN/Purchase Invoice save.

## APIs
- `GET /api/inventory` — stock balances with low-stock flag
- `GET /api/inventory/movements?type=...&itemId=...` — filtered movement log
- `POST /api/inventory/movements` — create manual adjustment
