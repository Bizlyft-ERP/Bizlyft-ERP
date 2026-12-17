# WhatsApp Integration Plan

## Overview
Enable customers to send invoices (PDF), payment reminders, quotations, and other documents to their clients via WhatsApp directly from Bizlyft ERP.

## Phase 1: Free — WhatsApp Web URL Scheme (No Cost, No Setup)

### How it works
- "Share via WhatsApp" button on every voucher/invoice row
- Click triggers two actions:
  1. Downloads the PDF (rendered via Crystal Reports on port 5100)
  2. Opens `https://wa.me/{phone}?text={formatted message}` in a new browser tab
- Customer manually attaches the downloaded PDF in WhatsApp Web and hits Send

### Message Templates (pre-filled text)
- **Invoice**: "Dear {customerName}, your invoice {docNumber} dated {date} for Rs.{amount} is attached. Thank you for your business. — {companyName}"
- **Payment Reminder**: "Dear {customerName}, this is a reminder that invoice {docNumber} for Rs.{amount} was due on {dueDate}. Kindly arrange payment at the earliest. — {companyName}"
- **Quotation**: "Dear {customerName}, please find attached quotation {docNumber} dated {date} for Rs.{amount}. Valid for 30 days. — {companyName}"
- **Delivery Challan**: "Dear {customerName}, goods as per challan {docNumber} dated {date} have been dispatched. — {companyName}"

### Scope
- WhatsApp button on: Sales Invoice, Sales Quotation, Proforma Invoice, Sales Challan, Purchase Order
- Payment Reminder bulk view: list overdue invoices with one-click WhatsApp button per customer
- Settings page: tenant can customize message templates

### Limitations
- PDF must be manually attached (WhatsApp URL scheme doesn't support file attachments)
- Each message opens a new tab, requires manual Send click
- No bulk/batch sending
- No delivery tracking

## Phase 2: Paid — BSP API Integration (Premium Feature)

### Recommended Provider
**Gupshup** — Meta-approved BSP, competitive India pricing (~Rs.0.50/business-initiated message), supports PDF attachments and template messages.

Alternatives: Twilio, Wati, Interakt

### How it works
- Fully automated: one click sends the PDF + message via API, no manual steps
- Supports bulk payment reminders (send to all overdue customers at once)
- Delivery tracking: sent, delivered, read receipts
- Pre-approved WhatsApp message templates (required by Meta)

### Configuration (per tenant)
- BSP API key and secret
- Registered WhatsApp Business number
- Message template IDs (mapped to form types)
- Webhook URL for delivery receipts

### New models needed
```
WhatsAppConfig (tenant settings)
WhatsAppLog (message history: recipient, template, status, timestamps)
```

### Scope
- Send invoice/quotation/challan PDF with one click
- Bulk payment reminders with scheduling
- Message history and delivery status dashboard
- Template management UI

### Pricing consideration
- Per-message cost passed to tenant or bundled in plan
- Could be a plan upgrade feature (e.g., PRO plan includes WhatsApp)

## Decision Needed
- Start with Phase 1 (free, immediate) or go straight to Phase 2 (paid, full automation)?
- If Phase 2: which BSP provider?
- Should WhatsApp be available on all plans or only premium?
