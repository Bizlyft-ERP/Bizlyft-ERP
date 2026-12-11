import { SalesVoucherPage } from '@/components/SalesVoucherPage';

export default function ProformaInvoicePage() {
  return (
    <SalesVoucherPage
      docType="PROFORMA_INVOICE"
      title="Proforma Invoice"
      subtitle="Create proforma invoices for advance payments and convert to Sales Challan."
      nextVoucher={{ href: '/sales/challan', label: 'Convert → Challan' }}
    />
  );
}
