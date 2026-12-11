import { SalesVoucherPage } from '@/components/SalesVoucherPage';

export default function SalesEnquiryPage() {
  return (
    <SalesVoucherPage
      docType="SALES_ENQUIRY"
      title="Sales Enquiry"
      subtitle="Capture customer enquiries and convert partial or full quantities to quotations."
      nextVoucher={{ href: '/sales/quotation', label: 'Convert → Quotation' }}
    />
  );
}
