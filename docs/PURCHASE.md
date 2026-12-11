# Bizlyft — Purchase Module

## Dedicated Voucher Pages
Each purchase voucher has its own dedicated route backed by the shared `PurchaseVoucherPage` component (`src/components/PurchaseVoucherPage.tsx`):
1. **Purchase Order** (`/purchase/order`, `PO-XXXX`) — Supplier selection, expected delivery date → *Convert → GRN*
2. **Goods Receipt Note** (`/purchase/grn`, `GRN-XXXX`) — Received quantities against PO → *Convert → Invoice*
3. **Purchase Invoice** (`/purchase/invoice`, `PINV-XXXX`) — Final supplier billing with input GST
4. **Purchase Return** (`/purchase/return`, `PR-XXXX`) — Return items against a purchase invoice

## Conversion & Pending Report
- **Partial & Selective Conversion**: Converting a voucher pre-fills remaining quantities (`quantity - convertedQty`). Users can adjust or exclude items; excluded items remain pending.
- **Pending Report**: `GET /api/purchase/pending?docType=...` lists all items with `pendingQty > 0`.

## Supplier Rate Pickup
- Reuses the same `LedgerItemRate` model as sales — stores last transacted rate & discount per supplier+item pair.
- **Auto-fill**: When a supplier is selected and an item is picked, the last rate & discount are fetched and pre-filled.
- **Rate History (F3)**: Press F3 on the Rate field to view up to 20 historical rates from past purchase vouchers.

## Input GST Calculation
- Automatic **CGST + SGST** (intra-state) vs. **IGST** (inter-state) calculation per line item.
- Input GST flows into GSTR-3B as input tax credit.

## APIs
- `GET /api/purchase?docType=...`, `POST /api/purchase`
- `PATCH /api/purchase/[id]`, `DELETE /api/purchase/[id]`
- `GET /api/purchase/pending?docType=...`
- `GET /api/purchase/last-rate?ledgerId=...&itemId=...`
- `GET /api/purchase/rate-history?ledgerId=...&itemId=...`
