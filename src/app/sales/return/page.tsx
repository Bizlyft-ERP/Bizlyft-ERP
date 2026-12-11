import { SalesVoucherPage } from '@/components/SalesVoucherPage';

export default function SalesReturnPage() {
  return (
    <SalesVoucherPage
      docType="SALES_RETURN"
      title="Sales Return"
      subtitle="Record customer returns and credit notes against original invoices."
    />
  );
}
