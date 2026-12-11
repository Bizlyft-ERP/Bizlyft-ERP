import { PurchaseVoucherPage } from '@/components/PurchaseVoucherPage';

export default function PurchaseInvoicePage() {
  return (
    <PurchaseVoucherPage
      docType="PURCHASE_INVOICE"
      title="Purchase Invoice"
      subtitle="Record supplier invoices and book stock inward"
    />
  );
}
