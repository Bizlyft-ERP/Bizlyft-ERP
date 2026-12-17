'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';

interface PrintButtonProps {
  templateName: string;
  parameters: Record<string, unknown>;
  label?: string;
}

export function PrintButton({ templateName, parameters, label = 'Print' }: PrintButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handlePrint() {
    setLoading(true);
    try {
      const res = await fetch('/api/reports/print', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateName, parameters }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Print failed' }));
        alert(err.error || 'Print failed');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      alert('Could not connect to report server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={handlePrint} disabled={loading}>
      <Printer className="mr-2 h-4 w-4" />
      {loading ? 'Generating...' : label}
    </Button>
  );
}
