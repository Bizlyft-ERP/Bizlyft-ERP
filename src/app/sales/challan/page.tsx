import { SalesVoucherPage } from '@/components/SalesVoucherPage';

export default function SalesChallanPage() {
  return (
    <SalesVoucherPage
      docType="SALES_CHALLAN"
      title="Sales Challan"
      subtitle="Dispatch goods with vehicle & LR details and convert to Sales Invoice."
      nextVoucher={{ href: '/sales/invoice', label: 'Convert → Invoice' }}
    />
  );
}
