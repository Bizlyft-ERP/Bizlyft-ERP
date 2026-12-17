# Bizlyft ERP

GST-ready, multi-tenant ERP built for Hardware & Tools SMBs. Handles B2B and B2C billing, inventory, accounting, and GST compliance — all from a single web app.

![Next.js](https://img.shields.io/badge/Next.js-16.5-black?logo=next.js)
![Prisma](https://img.shields.io/badge/Prisma-6.x-2D3748?logo=prisma)
![SQL Server](https://img.shields.io/badge/SQL%20Server-2022-CC2927?logo=microsoftsqlserver)
![License](https://img.shields.io/badge/License-Proprietary-blue)

## Features

### Sales Cycle
- **Full document flow**: Enquiry → Quotation → Proforma → Challan → Invoice → Return
- Auto-calculated GST (CGST/SGST/IGST) based on place of supply
- Configurable voucher series with FY-based (`25-26/INV-0001`) and shortcode-based (`HQ/INV-0001`) prefixes
- Profit calculation per invoice line with configurable costing methods (Last Purchase, Weighted Average, FIFO)
- Crystal Reports integration for PDF invoice printing

### Purchase Cycle
- Purchase Order → GRN (Goods Receipt Note) → Invoice → Return
- Purchase rate history and last-rate lookup
- Pending PO tracking

### Accounting
- Payments, Receipts, and Journal entries
- Ledger master with groups (Assets, Liabilities, Income, Expense)
- Ledger statement with opening/closing balances

### Inventory
- Real-time stock tracking with movement history
- Low stock alerts with configurable reorder levels
- Automatic stock updates on sales/purchase document save

### GST Compliance
- GSTR-1, GSTR-2 Reconciliation, GSTR-3B reports
- HSN Summary report
- Tax Summary by rate slab
- GSTR-1 JSON export for government portal upload

### Financial Reports
- Trial Balance, Balance Sheet, Profit & Loss
- Aging report (receivables/payables)
- Profit report with monthly trend chart and customer/item breakdowns

### Multi-Tenancy
- Tenant isolation with per-tenant databases
- Subscription management (Active/Suspended)
- Super Admin portal for tenant provisioning

### Access Control
- Role-based permissions (RBAC)
- Granular module-level access control

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.5 (App Router) |
| UI | React 19, Tailwind CSS 4, Lucide icons |
| ORM | Prisma 6 with SQL Server |
| Auth | Session-based with HTTP-only cookies |
| Design | Apple HIG-inspired (`#FBFBFD` canvas, `#007AFF` accents) |
| Printing | Crystal Reports external API |
| Hosting | Windows Server via NSSM service |

## Getting Started

### Prerequisites

- Node.js 20+
- SQL Server 2019+ (or Azure SQL)
- Crystal Reports API server (optional, for PDF printing)

### Setup

1. Clone the repository:
   ```powershell
   git clone https://github.com/your-org/bizlyft.git
   cd bizlyft
   ```

2. Install dependencies:
   ```powershell
   npm install
   ```

3. Configure environment variables:
   ```powershell
   copy .env.example .env
   ```

   Required variables:
   ```env
   DATABASE_URL="sqlserver://localhost;database=Bizlyft-Admin;integratedSecurity=true;trustServerCertificate=true"
   TENANT_DATABASE_URL="sqlserver://localhost;database=Bizlyft-DEMO;integratedSecurity=true;trustServerCertificate=true"
   SESSION_SECRET="your-secret-key"
   CRYSTAL_REPORTS_API_URL="http://localhost:5000"
   ```

4. Push the database schema:
   ```powershell
   npx prisma db push
   ```

5. Start the dev server:
   ```powershell
   npm run dev
   ```

   The app runs at [http://localhost:3000](http://localhost:3000).

### Production (Windows Server)

The app runs as a Windows service via NSSM:

```powershell
npm run build
nssm install BizlyftERP "C:\Program Files\nodejs\node.exe" "C:\Personal\Bizlyft\node_modules\.bin\next" start
nssm set BizlyftERP AppDirectory "C:\Personal\Bizlyft"
Start-Service BizlyftERP
```

## Project Structure

```
src/
├── app/
│   ├── api/              # API routes (REST)
│   ├── sales/            # Sales document pages
│   ├── purchase/         # Purchase document pages
│   ├── accounting/       # Payments, Receipts, Journals
│   ├── inventory/        # Stock & movement tracking
│   ├── masters/          # Company, Items, Ledgers
│   ├── reports/          # GST & financial reports
│   ├── settings/         # RBAC roles & users
│   └── login/            # Authentication
├── components/
│   └── forms/            # Reusable form components
├── lib/
│   ├── tenant-prisma.ts  # Multi-tenant DB resolver
│   ├── doc-number.ts     # Voucher number generation
│   └── session.ts        # Auth session management
└── prisma/
    └── schema.prisma     # Database schema
```

## Screenshots

*Coming soon*

## License

Proprietary. All rights reserved.
