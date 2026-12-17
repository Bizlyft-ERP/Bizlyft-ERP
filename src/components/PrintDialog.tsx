'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Printer, X, FileText, Star, Loader2, Download, Copy } from 'lucide-react';

interface PrintTemplate {
  id: string;
  name: string;
  formType: string;
  paperSize: string;
  fileName: string;
  copyLabels: string;
  isDefault: boolean;
}

interface PrintDialogProps {
  formType: string;
  parameters: Record<string, string | number>;
  trigger?: React.ReactNode;
}

export function PrintDialog({ formType, parameters, trigger }: PrintDialogProps) {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<PrintTemplate[]>([]);
  const [selected, setSelected] = useState<PrintTemplate | null>(null);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch(`/api/print-templates?formType=${formType}`)
      .then((r) => r.ok ? r.json() : [])
      .then((data: PrintTemplate[]) => {
        setTemplates(data);
        const def = data.find((t) => t.isDefault) || data[0];
        if (def && !selected) setSelected(def);
      });
  }, [open, formType]);

  useEffect(() => {
    if (!selected || !open) return;
    setPdfUrl(null);
    setLoading(true);
    const labels = (selected.copyLabels || 'Original').split(',').map(l => l.trim());
    fetch('/api/reports/print', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ templateName: selected.fileName, parameters: { ...parameters, CopyType: labels[0] } }),
    })
      .then((r) => {
        if (!r.ok) throw new Error('Failed to render');
        return r.blob();
      })
      .then((blob) => setPdfUrl(URL.createObjectURL(blob)))
      .catch(() => setPdfUrl(null))
      .finally(() => setLoading(false));

    return () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); };
  }, [selected?.id, open]);

  function handleClose() {
    setOpen(false);
    setSelected(null);
    setPdfUrl(null);
  }

  async function handlePrint() {
    if (!selected) return;
    const labels = (selected.copyLabels || 'Original').split(',').map(l => l.trim());
    setPrinting(true);

    try {
      for (const label of labels) {
        const res = await fetch('/api/reports/print', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ templateName: selected.fileName, parameters: { ...parameters, CopyType: label } }),
        });
        if (!res.ok) continue;
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);

        await new Promise<void>((resolve) => {
          const iframe = document.createElement('iframe');
          iframe.style.display = 'none';
          iframe.src = url;
          document.body.appendChild(iframe);
          iframe.onload = () => {
            iframe.contentWindow?.print();
            setTimeout(() => {
              document.body.removeChild(iframe);
              URL.revokeObjectURL(url);
              resolve();
            }, 1500);
          };
        });
      }
    } finally {
      setPrinting(false);
    }
  }

  function handleDownload() {
    if (!pdfUrl || !selected) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = `${selected.name.replace(/\s+/g, '_')}.pdf`;
    a.click();
  }

  const copyCount = selected ? (selected.copyLabels || 'Original').split(',').length : 1;

  return (
    <>
      {trigger ? (
        <span onClick={() => setOpen(true)}>{trigger}</span>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          <Printer className="w-4 h-4 mr-1" /> Print
        </Button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background rounded-xl shadow-2xl w-[900px] max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <h2 className="text-sm font-semibold">Print Document</h2>
              <button onClick={handleClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>

            <div className="flex flex-1 min-h-0">
              {/* Template list */}
              <div className="w-56 border-r p-3 space-y-1 overflow-y-auto">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Select Format</p>
                {templates.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">No templates available for this form.</p>
                ) : (
                  templates.map((t) => {
                    const labels = (t.copyLabels || 'Original').split(',');
                    return (
                      <button
                        key={t.id}
                        onClick={() => setSelected(t)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${selected?.id === t.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted'}`}
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-medium truncate flex items-center gap-1">
                              {t.name}
                              {t.isDefault && <Star className="w-3 h-3 text-amber-500 shrink-0" />}
                            </div>
                            <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                              {t.paperSize}
                              {labels.length > 1 && <><Copy className="w-2.5 h-2.5" /> ×{labels.length}</>}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Preview */}
              <div className="flex-1 bg-muted/30 flex flex-col min-h-0">
                {selected && copyCount > 1 && (
                  <div className="px-4 pt-3 flex gap-1.5 flex-wrap">
                    {(selected.copyLabels || 'Original').split(',').map((label, i) => (
                      <span key={i} className="text-[10px] px-2 py-1 rounded-md bg-primary/10 text-primary font-medium">
                        {label.trim()}
                      </span>
                    ))}
                    <span className="text-[10px] text-muted-foreground self-center ml-1">
                      — {copyCount} copies will be sent to printer
                    </span>
                  </div>
                )}
                <div className="flex-1 flex items-center justify-center p-4">
                  {loading ? (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Loader2 className="w-8 h-8 animate-spin" />
                      <p className="text-sm">Generating preview...</p>
                    </div>
                  ) : pdfUrl ? (
                    <iframe src={pdfUrl} className="w-full h-full rounded border bg-white" title="Print preview" />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {templates.length === 0 ? 'No templates assigned to this form.' : 'Select a format to preview.'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t">
              <Button variant="outline" size="sm" onClick={handleDownload} disabled={!pdfUrl}>
                <Download className="w-4 h-4 mr-1" /> Download PDF
              </Button>
              <Button size="sm" onClick={handlePrint} disabled={!pdfUrl || printing}>
                {printing ? (
                  <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Printing...</>
                ) : (
                  <><Printer className="w-4 h-4 mr-1" /> Print{copyCount > 1 ? ` (${copyCount} copies)` : ''}</>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
