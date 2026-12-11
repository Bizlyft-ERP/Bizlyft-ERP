# 53 ERP — Sales & GST Billing Module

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

## APIs
- `GET /api/sales?docType=...`, `POST /api/sales`
- `PATCH /api/sales/[id]`, `DELETE /api/sales/[id]` (restores `convertedQty` on source items)
- `GET /api/sales/pending?docType=...`
