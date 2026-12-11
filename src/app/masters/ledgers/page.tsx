'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { TableSkeleton } from '@/components/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { LedgerForm } from '@/components/forms/LedgerForm';

type LedgerFilter = 'ALL' | 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';

interface Ledger {
  id: string; code: string; name: string; type: 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';
  groupName: string; gstin: string | null; stateName: string | null; phone: string | null;
  creditLimit: string; openingBalance: string; openingBalanceType: 'DR' | 'CR';
  isInterState: boolean;
}

const TABS: { key: LedgerFilter; label: string }[] = [
  { key: 'ALL', label: 'All Ledgers' },
  { key: 'CUSTOMER', label: 'Customers' },
  { key: 'SUPPLIER', label: 'Suppliers' },
  { key: 'GENERAL_LEDGER', label: 'General Ledger' },
];

export default function LedgerMasterPage() {
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [filter, setFilter] = useState<LedgerFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLedger, setEditingLedger] = useState<Ledger | null>(null);

  async function loadLedgers(activeFilter: LedgerFilter) {
    setLoading(true);
    try {
      const url = activeFilter === 'ALL' ? '/api/ledgers' : `/api/ledgers?type=${activeFilter}`;
      const res = await fetch(url);
      if (res.ok) setLedgers(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadLedgers(filter); }, [filter]);

  function handleEdit(l: Ledger) {
    setEditingLedger(l);
    setShowForm(true);
  }

  async function handleDelete(l: Ledger) {
    if (!confirm(`Delete ledger ${l.name} (${l.code})?`)) return;
    const res = await fetch(`/api/ledgers/${l.id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Ledger deleted'); await loadLedgers(filter); } else { toast.error('Failed to delete ledger'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ledger Master</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Customers (B2B &amp; B2C), Suppliers, and General Ledger accounts.</p>
        </div>
        {!showForm && (
          <Button onClick={() => { setEditingLedger(null); setShowForm(true); }}>
            <Plus className="w-4 h-4" /> Add Ledger
          </Button>
        )}
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as LedgerFilter)}>
        <TabsList>
          {TABS.map((t) => <TabsTrigger key={t.key} value={t.key}>{t.label}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {showForm && (
        <LedgerForm
          editingId={editingLedger?.id || null}
          initialValues={editingLedger ? {
            code: editingLedger.code, name: editingLedger.name, type: editingLedger.type,
            groupName: editingLedger.groupName, gstin: editingLedger.gstin || '',
            stateCode: '', stateName: editingLedger.stateName || '', phone: editingLedger.phone || '',
            email: '', creditLimit: editingLedger.creditLimit, creditDays: '30',
            openingBalance: editingLedger.openingBalance, openingBalanceType: editingLedger.openingBalanceType,
            isInterState: editingLedger.isInterState,
          } : undefined}
          onSaved={() => { setShowForm(false); setEditingLedger(null); loadLedgers(filter); }}
          onCancel={() => { setShowForm(false); setEditingLedger(null); }}
        />
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={5} columns={6} />
          ) : ledgers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No ledgers found</div>
              <div className="text-sm text-muted-foreground">Add your customers, suppliers, or general ledger accounts.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead><TableHead>Account Name</TableHead><TableHead>Type</TableHead>
                  <TableHead>Group</TableHead><TableHead>GSTIN</TableHead><TableHead>Supply</TableHead>
                  <TableHead className="text-right">Opening Bal.</TableHead><TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledgers.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{l.code}</TableCell>
                    <TableCell className="font-medium">{l.name}</TableCell>
                    <TableCell><Badge variant="secondary">{l.type.replace('_', ' ')}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{l.groupName}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{l.gstin || '—'}</TableCell>
                    <TableCell><Badge variant={l.isInterState ? 'default' : 'secondary'}>{l.isInterState ? 'Inter-State' : 'Intra-State'}</Badge></TableCell>
                    <TableCell className="text-right tabular-nums">₹{l.openingBalance} {l.openingBalanceType}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(l)}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(l)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
