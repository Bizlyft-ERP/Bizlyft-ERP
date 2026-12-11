import { PurchaseVoucherPage } from '@/components/PurchaseVoucherPage';

export default function PurchaseOrderPage() {
  return (
    <PurchaseVoucherPage
      docType="PURCHASE_ORDER"
      title="Purchase Order"
      subtitle="Create and manage purchase orders to suppliers"
      nextVoucher={{ href: '/purchase/grn', label: 'Convert to GRN' }}
    />
  );
}
