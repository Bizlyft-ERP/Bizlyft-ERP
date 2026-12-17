'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, Trash2, Edit2, FileText, Star } from 'lucide-react';

interface PrintTemplate {
  id: string;
  name: string;
  formType: string;
  paperSize: string;
  fileName: string;
  copyLabels: string;
  active: boolean;
  isDefault: boolean;
}

const FORM_TYPES = [
  { value: 'SALES_ENQUIRY', label: 'Sales Enquiry' },
  { value: 'SALES_QUOTATION', label: 'Sales Quotation' },
  { value: 'PROFORMA_INVOICE', label: 'Proforma Invoice' },
  { value: 'SALES_CHALLAN', label: 'Delivery Challan' },
  { value: 'SALES_INVOICE', label: 'Sales Invoice' },
  { value: 'SALES_RETURN', label: 'Sales Return' },
  { value: 'PURCHASE_ORDER', label: 'Purchase Order' },
  { value: 'PURCHASE_GRN', label: 'GRN' },
  { value: 'PURCHASE_INVOICE', label: 'Purchase Invoice' },
  { value: 'PURCHASE_RETURN', label: 'Purchase Return' },
];

const PAPER_SIZES = ['A4', 'A5', 'A3', 'Letter'];

export default function PrintTemplatesPage() {
  const [templates, setTemplates] = useState<PrintTemplate[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PrintTemplate | null>(null);
  const [name, setName] = useState('');
  const [formType, setFormType] = useState('');
  const [paperSize, setPaperSize] = useState('A4');
  const [fileName, setFileName] = useState('');
  const [copyLabels, setCopyLabels] = useState('Original');
  const [isDefault, setIsDefault] = useState(false);
  const [filterForm, setFilterForm] = useState('');

  async function load() {
    const res = await fetch('/api/print-templates');
    if (res.ok) setTemplates(await res.json());
  }
  useEffect(() => { load(); }, []);

  function startNew() {
    setEditing(null); setName(''); setFormType(''); setPaperSize('A4'); setFileName(''); setCopyLabels('Original'); setIsDefault(false); setShowForm(true);
  }
  function startEdit(t: PrintTemplate) {
    setEditing(t); setName(t.name); setFormType(t.formType); setPaperSize(t.paperSize); setFileName(t.fileName); setCopyLabels(t.copyLabels || 'Original'); setIsDefault(t.isDefault); setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const body = { name, formType, paperSize, fileName, copyLabels, isDefault };
    if (editing) {
      const res = await fetch(`/api/print-templates/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) { toast.success('Template updated'); setShowForm(false); await load(); } else { toast.error((await res.json()).error); }
    } else {
      const res = await fetch('/api/print-templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) { toast.success('Template created'); setShowForm(false); await load(); } else { toast.error((await res.json()).error); }
    }
  }

  async function toggleActive(t: PrintTemplate) {
    await fetch(`/api/print-templates/${t.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !t.active }) });
    await load();
  }

  async function setDefault(t: PrintTemplate) {
    await fetch(`/api/print-templates/${t.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isDefault: true }) });
    toast.success(`"${t.name}" set as default for ${getFormLabel(t.formType)}`);
    await load();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/print-templates/${id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Template deleted'); await load(); } else { toast.error((await res.json()).error); }
  }

  function getFormLabel(val: string) {
    return FORM_TYPES.find((f) => f.value === val)?.label || val;
  }

  const filtered = filterForm ? templates.filter((t) => t.formType === filterForm) : templates;
  const grouped = FORM_TYPES.map((ft) => ({
    ...ft,
    templates: filtered.filter((t) => t.formType === ft.value),
  })).filter((g) => g.templates.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Print Templates</h1>
          <p className="text-sm text-muted-foreground">Manage Crystal Reports templates assigned to each form.</p>
        </div>
        <Button onClick={startNew}><Plus className="w-4 h-4 mr-1" /> Add Template</Button>
      </div>

      <div className="flex gap-1 flex-wrap">
        <button onClick={() => setFilterForm('')} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${!filterForm ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}>All</button>
        {FORM_TYPES.map((ft) => (
          <button key={ft.value} onClick={() => setFilterForm(ft.value)} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${filterForm === ft.value ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}>{ft.label}</button>
        ))}
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Template' : 'Add Template'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Template Name *</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sales Invoice A4 Standard" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Form Type *</Label>
                  <select value={formType} onChange={(e) => setFormType(e.target.value)} required className="w-full h-9 rounded-md border bg-background px-3 text-sm">
                    <option value="">Select form...</option>
                    {FORM_TYPES.map((ft) => <option key={ft.value} value={ft.value}>{ft.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Paper Size *</Label>
                  <select value={paperSize} onChange={(e) => setPaperSize(e.target.value)} required className="w-full h-9 rounded-md border bg-background px-3 text-sm">
                    {PAPER_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Report File Name * (.rpt)</Label>
                  <Input value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="SalesInvoice_A4.rpt" required />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label className="text-xs">Copy Labels (comma-separated)</Label>
                  <Input value={copyLabels} onChange={(e) => setCopyLabels(e.target.value)} placeholder="Original,Duplicate,Triplicate" />
                  <p className="text-[10px] text-muted-foreground">Each label prints a separate copy with that text in the header. e.g. Original,Duplicate,Triplicate</p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="accent-primary" />
                Set as default for this form type
              </label>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit">{editing ? 'Update' : 'Add Template'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {grouped.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No templates yet. Add one to get started.</CardContent></Card>
      ) : (
        grouped.map((g) => (
          <div key={g.value}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{g.label}</h3>
            <div className="grid gap-2">
              {g.templates.map((t) => (
                <Card key={t.id} className={!t.active ? 'opacity-50' : ''}>
                  <CardContent className="py-3 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{t.name}</span>
                        {t.isDefault && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 flex items-center gap-0.5"><Star className="w-2.5 h-2.5" /> Default</span>}
                        {!t.active && <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Inactive</span>}
                      </div>
                      <p className="text-xs text-muted-foreground">{t.paperSize} · {t.fileName} · {(t.copyLabels || 'Original').split(',').length} {(t.copyLabels || 'Original').split(',').length === 1 ? 'copy' : 'copies'} ({t.copyLabels || 'Original'})</p>
                    </div>
                    <div className="flex gap-1">
                      {!t.isDefault && t.active && <Button variant="ghost" size="sm" onClick={() => setDefault(t)} title="Set as default"><Star className="w-4 h-4" /></Button>}
                      <Button variant="ghost" size="sm" onClick={() => toggleActive(t)}>{t.active ? 'Disable' : 'Enable'}</Button>
                      <Button variant="ghost" size="sm" onClick={() => startEdit(t)}><Edit2 className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(t.id)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
