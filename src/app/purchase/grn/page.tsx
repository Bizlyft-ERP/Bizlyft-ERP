import { PurchaseVoucherPage } from '@/components/PurchaseVoucherPage';

export default function GoodsReceiptNotePage() {
  return (
    <PurchaseVoucherPage
      docType="GOODS_RECEIPT_NOTE"
      title="Goods Receipt Note"
      subtitle="Record goods received against purchase orders"
      nextVoucher={{ href: '/purchase/invoice', label: 'Convert to Invoice' }}
    />
  );
}
