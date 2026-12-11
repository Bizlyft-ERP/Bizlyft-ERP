'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { TableSkeleton } from '@/components/TableSkeleton';

const ACTION_OPTIONS = [
  'All', 'LOGIN', 'LOGOUT', 'CREATE_DOCUMENT', 'DELETE_DOCUMENT', 'UPDATE_DOCUMENT',
  'CREATE_TENANT', 'TOGGLE_TENANT', 'CREATE_ITEM', 'CREATE_LEDGER', 'DELETE_ITEM', 'DELETE_LEDGER',
];

function actionColor(action: string) {
  if (action === 'LOGIN' || action === 'LOGOUT') return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
  if (action.startsWith('CREATE')) return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
  if (action.startsWith('DELETE')) return 'bg-red-500/10 text-red-600 border-red-500/20';
  if (action.startsWith('TOGGLE') || action.startsWith('UPDATE')) return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
  return '';
}

interface LogEntry {
  id: string;
  tenantId: string | null;
  companyCode: string | null;
  username: string | null;
  action: string;
  resource: string | null;
  resourceId: string | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export default function ActivityLogPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('');

  async function loadLogs(p: number) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: '50' });
      if (actionFilter !== 'All') params.set('action', actionFilter);
      if (companyFilter.trim()) params.set('companyCode', companyFilter.trim());
      const res = await fetch(`/api/super-admin/activity?${params}`);
      if (res.status === 401) { router.push('/super-admin/login'); return; }
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setTotalPages(data.totalPages);
        setTotal(data.total);
        setPage(data.page);
      }
    } finally { setLoading(false); }
  }

  useEffect(() => { loadLogs(1); }, [actionFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  function formatTimestamp(iso: string) {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function parseDetails(details: string | null): string {
    if (!details) return '—';
    try {
      const obj = JSON.parse(details);
      return Object.entries(obj).map(([k, v]) => `${k}: ${v}`).join(', ');
    } catch { return details; }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-foreground text-background flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Activity Log</h1>
            <p className="text-sm text-muted-foreground">Track logins, document creation, and system events across all tenants</p>
          </div>
        </div>
        <Badge variant="secondary" className="tabular-nums">{total} events</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
        >
          {ACTION_OPTIONS.map((a) => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
        </select>
        <Input
          placeholder="Filter by company code..."
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          className="w-48 h-9"
        />
        <Button variant="outline" size="sm" onClick={() => loadLogs(1)}>Refresh</Button>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="w-4 h-4" /> Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={8} columns={6} />
          ) : logs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Activity className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No activity recorded yet</div>
              <div className="text-sm text-muted-foreground">Events will appear here as users interact with the system.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs tabular-nums whitespace-nowrap">{formatTimestamp(log.createdAt)}</TableCell>
                    <TableCell className="text-sm">{log.username || '—'}</TableCell>
                    <TableCell className="font-mono text-xs text-primary">{log.companyCode || '—'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={actionColor(log.action)}>
                        {log.action.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{log.resource || '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{parseDetails(log.details)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground tabular-nums">
            Page {page} of {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => loadLogs(page - 1)}>
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => loadLogs(page + 1)}>
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
