# Bizlyft — Masters Module

## 1. Company Master (`/masters/company`)
- **Model**: `Company`
- **Fields**: `name`, `legalName`, `gstin`, `pan`, `stateCode`, `stateName`, `address`, `city`, `pincode`, `phone`, `email`, `bankName`, `bankAccountNo`, `bankIfsc`, `invoicePrefix`, `isDefault`.
- **API**: `GET /api/companies`, `POST /api/companies`

## 2. Item Master & GST Slabs (`/masters/items`)
- **Models**: `GstTaxSlab`, `Item`
- **GST Slabs**: `name` (e.g., `GST 18%`), `rate`, `cgstRate`, `sgstRate`, `igstRate`.
- **Items**: `sku`, `barcode`, `name`, `category`, `brand`, `hsnCode`, `gstSlabId`, `baseUnit`, `purchaseUnit`, `conversionFactor`, `purchasePrice`, `sellingPrice`, `mrp`, `minStockLevel`.
- **APIs**:
  - `GET /api/gst-slabs`, `POST /api/gst-slabs`
  - `GET /api/items`, `POST /api/items`, `PATCH /api/items/[id]`, `DELETE /api/items/[id]`

## 3. Ledger Master (`/masters/ledgers`)
- **Model**: `Ledger`
- **Types (`LedgerType`)**: `CUSTOMER` (B2B & B2C), `SUPPLIER`, `GENERAL_LEDGER`.
- **Fields**: `code`, `name`, `type`, `groupName`, `gstin`, `stateCode`, `stateName`, `phone`, `email`, `creditLimit`, `creditDays`, `openingBalance`, `openingBalanceType` (`DR` | `CR`), `isInterState` (Boolean — when checked, vouchers auto-select IGST instead of CGST+SGST).
- **API**: `GET /api/ledgers?type=...`, `POST /api/ledgers`, `PATCH /api/ledgers/[id]`, `DELETE /api/ledgers/[id]`

## 4. Ledger Item Rate (`LedgerItemRate`)
- **Purpose**: Stores the last transacted rate & discount per ledger+item pair for automatic rate pickup in vouchers.
- **Fields**: `ledgerId`, `itemId`, `rate`, `discountPercent`, `voucherType`, `voucherId`.
- **Constraint**: `@@unique([ledgerId, itemId])` — single upsert per pair, lightweight on storage as transactions grow.
- **Used by**: Both Sales and Purchase modules — any voucher save with a ledger+item upserts this record.

## 5. Stock Balance (`StockBalance`)
- **Purpose**: Running stock total per item, updated on every stock movement.
- **Fields**: `itemId`, `quantity`.
- **Constraint**: `@@unique([itemId])` — one balance record per item.

## 6. Stock Movement (`StockMovement`)
- **Purpose**: Audit trail of all stock changes (in, out, adjustments).
- **Fields**: `type` (`STOCK_IN` | `STOCK_OUT` | `ADJUSTMENT`), `itemId`, `quantity`, `reference`, `referenceId`.

## 7. Purchase Document (`PurchaseDocument` / `PurchaseDocumentItem`)
- **Purpose**: Mirrors `SalesDocument` for purchase vouchers (PO, GRN, Invoice, Return).
- **Fields**: Same structure as sales — `docType`, `docNumber`, `supplierId`, `items[]`, `convertedFromId`, GST fields.
- **Conversion**: PO → GRN → Invoice with `convertedQty` tracking, same pattern as sales.
