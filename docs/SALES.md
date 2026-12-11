# Bizlyft — Sales & GST Billing Module

## Dedicated Voucher Pages
Each sales voucher has its own dedicated route backed by the shared `SalesVoucherPage` component (`src/components/SalesVoucherPage.tsx`):
1. **Sales Enquiry** (`/sales/enquiry`, `ENQ-XXXX`) — Enquiry Source, Expected Closing Date → *Convert → Quotation*
2. **Sales Quotation** (`/sales/quotation`, `QTN-XXXX`) — Valid Until, Payment Terms → *Convert → Proforma*
3. **Proforma Invoice** (`/sales/proforma`, `PI-XXXX`) — Valid Until, Payment Terms → *Convert → Challan*
4. **Sales Challan** (`/sales/challan`, `DC-XXXX`) — Vehicle / Dispatch No., Transporter / LR No. → *Convert → Invoice*
5. **Sales Invoice** (`/sales/invoice`, `INV-XXXX`) — PO / Challan Ref #, Due Date
6. **Sales Return** (`/sales/return`, `SR-XXXX`) — Original Invoice #, Return Reason

## Conversion & Pending Report
- **Partial & Selective Conversion**: Converting a voucher pre-fills remaining quantities (`quantity - convertedQty`). Users can adjust quantities or exclude items (`qty = 0` or remove); excluded items remain pending.
- **Pending Report**: `GET /api/sales/pending?docType=...` lists all items with `pendingQty > 0`.

## Ledger-wise Rate Pickup
- **Model**: `LedgerItemRate` — stores last transacted rate & discount per ledger+item pair (`@@unique([ledgerId, itemId])`).
- **Auto-upsert**: On every voucher save (POST & PATCH), `LedgerItemRate` is upserted inside the same transaction for each line item with a `customerId` + `itemId`.
- **Auto-fill**: When a customer is selected and an item is picked, the last rate & discount are fetched and pre-filled. A History icon indicates the rate came from a prior transaction.
- **Rate History Popup (F3)**: Focus the Rate field on any line item and press **F3** to open a dropdown showing all historical rates from past vouchers for that customer + item (up to 20 entries). Click a row to apply its rate & discount.

## APIs
- `GET /api/sales?docType=...`, `POST /api/sales`
- `PATCH /api/sales/[id]`, `DELETE /api/sales/[id]` (restores `convertedQty` on source items)
- `GET /api/sales/pending?docType=...`
- `GET /api/sales/last-rate?ledgerId=...&itemId=...` — returns last rate & discount for a ledger+item pair
- `GET /api/sales/rate-history?ledgerId=...&itemId=...` — returns up to 20 historical rates from past vouchers
