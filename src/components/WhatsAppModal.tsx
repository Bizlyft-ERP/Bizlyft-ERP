'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X, Send, Loader2, MessageCircle } from 'lucide-react';

interface WhatsAppModalProps {
  open: boolean;
  onClose: () => void;
  docType: string;
  docId: string;
  docNumber: string;
  docDate: string;
  customerName: string;
  customerPhone: string | null;
  grandTotal: string;
  companyCode: string;
}

const DOC_TYPE_LABELS: Record<string, string> = {
  SALES_ENQUIRY: 'Enquiry',
  SALES_QUOTATION: 'Quotation',
  PROFORMA_INVOICE: 'Proforma Invoice',
  SALES_CHALLAN: 'Delivery Challan',
  SALES_INVOICE: 'Invoice',
  SALES_RETURN: 'Sales Return',
  PURCHASE_ORDER: 'Purchase Order',
  PURCHASE_GRN: 'GRN',
  PURCHASE_INVOICE: 'Purchase Invoice',
  PURCHASE_RETURN: 'Purchase Return',
};

function formatPhone(phone: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length === 12) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function WhatsAppModal({
  open,
  onClose,
  docType,
  docId,
  docNumber,
  docDate,
  customerName,
  customerPhone,
  grandTotal,
  companyCode,
}: WhatsAppModalProps) {
  const [phone, setPhone] = useState(formatPhone(customerPhone));
  const [loading, setLoading] = useState(false);
  const [countryCode, setCountryCode] = useState('91');

  if (!open) return null;

  const docLabel = DOC_TYPE_LABELS[docType] || docType;

  async function handleSend() {
    const fullPhone = phone.startsWith(countryCode) ? phone : `${countryCode}${phone.replace(/\D/g, '')}`;
    if (fullPhone.replace(/\D/g, '').length < 10) return;

    setLoading(true);
    try {
      // Generate print code for the document link
      const res = await fetch('/api/reports/print-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docType, docId, docNumber }),
      });

      let documentLink = '';
      if (res.ok) {
        const { code } = await res.json();
        const baseUrl = window.location.origin;
        documentLink = `${baseUrl}/print/${companyCode}/${code}`;
      }

      const message = [
        `${docLabel} No: ${docNumber}`,
        `Date: ${formatDate(docDate)}`,
        `Amount: ₹${Number(grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        '',
        documentLink ? `View Document: ${documentLink}` : '',
        '',
        `Thank you for your business!`,
      ].filter(Boolean).join('\n');

      const encoded = encodeURIComponent(message);
      const digits = fullPhone.replace(/\D/g, '');
      window.open(`https://web.whatsapp.com/send?phone=${digits}&text=${encoded}`, '_blank');
      onClose();
    } catch {
      // Still open WhatsApp without the document link
      const message = [
        `${docLabel} No: ${docNumber}`,
        `Date: ${formatDate(docDate)}`,
        `Amount: ₹${Number(grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        '',
        `Thank you for your business!`,
      ].join('\n');

      const encoded = encodeURIComponent(message);
      const digits = fullPhone.replace(/\D/g, '');
      window.open(`https://web.whatsapp.com/send?phone=${digits}&text=${encoded}`, '_blank');
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-background rounded-xl shadow-2xl w-[420px] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#25D366]/10 border-b">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-[#25D366]" />
            <h2 className="text-sm font-semibold">Share via WhatsApp</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Document info */}
          <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{docLabel}</span>
              <span className="font-medium">{docNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer</span>
              <span className="font-medium">{customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-semibold">₹{Number(grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          {/* Phone input */}
          <div>
            <Label className="text-xs mb-1.5">WhatsApp Number</Label>
            <div className="flex gap-2">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="h-10 px-2 rounded-lg border text-sm bg-background w-20"
              >
                <option value="91">+91</option>
                <option value="971">+971</option>
                <option value="1">+1</option>
                <option value="44">+44</option>
              </select>
              <Input
                type="tel"
                value={phone.startsWith(countryCode) ? phone.slice(countryCode.length) : phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="9876543210"
                className="flex-1"
              />
            </div>
          </div>

          {/* Message preview */}
          <div>
            <Label className="text-xs mb-1.5">Message Preview</Label>
            <div className="rounded-lg bg-[#DCF8C6] p-3 text-sm text-[#303030] whitespace-pre-line leading-relaxed">
              {docLabel} No: {docNumber}{'\n'}
              Date: {formatDate(docDate)}{'\n'}
              Amount: ₹{Number(grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}{'\n'}
              {'\n'}
              View Document: (link will be generated){'\n'}
              {'\n'}
              Thank you for your business!
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button variant="outline" size="sm" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button
              size="sm"
              className="flex-1 bg-[#25D366] hover:bg-[#1FAD55] text-white"
              onClick={handleSend}
              disabled={loading || phone.replace(/\D/g, '').length < 10}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Send className="w-4 h-4 mr-1" />}
              Send via WhatsApp
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
