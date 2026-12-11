# 53 ERP — Masters Module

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
- **Fields**: `code`, `name`, `type`, `groupName`, `gstin`, `stateCode`, `stateName`, `phone`, `email`, `creditLimit`, `creditDays`, `openingBalance`, `openingBalanceType` (`DR` | `CR`).
- **API**: `GET /api/ledgers?type=...`, `POST /api/ledgers`, `PATCH /api/ledgers/[id]`, `DELETE /api/ledgers/[id]`

## 4. Ledger Item Rate (`LedgerItemRate`)
- **Purpose**: Stores the last transacted rate & discount per ledger+item pair for automatic rate pickup in vouchers.
- **Fields**: `ledgerId`, `itemId`, `rate`, `discountPercent`, `voucherType`, `voucherId`.
- **Constraint**: `@@unique([ledgerId, itemId])` — single upsert per pair, lightweight on storage as transactions grow.
