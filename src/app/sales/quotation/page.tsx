import { SalesVoucherPage } from '@/components/SalesVoucherPage';

export default function SalesQuotationPage() {
  return (
    <SalesVoucherPage
      docType="SALES_QUOTATION"
      title="Sales Quotation"
      subtitle="Issue B2B & B2C price quotes with GST and convert to Proforma Invoice."
      nextVoucher={{ href: '/sales/proforma', label: 'Convert → Proforma' }}
    />
  );
}
