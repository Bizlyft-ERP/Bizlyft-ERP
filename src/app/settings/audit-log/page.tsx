'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { History, ChevronLeft, ChevronRight, Search, Filter } from 'lucide-react';

interface AuditEntry {
  id: string;
  username: string;
  action: string;
  module: string;
  recordId: string | null;
  recordRef: string | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
}

const ACTION_STYLES: Record<string, { bg: string; color: string }> = {
  CREATE: { bg: '#E1F5EE', color: '#0F6E56' },
  UPDATE: { bg: '#E6F1FB', color: '#185FA5' },
  DELETE: { bg: '#FCEBEB', color: '#A32D2D' },
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterModule, setFilterModule] = useState('');
  const [filterAction, setFilterAction] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' });
      if (search) params.set('username', search);
      if (filterModule) params.set('module', filterModule);
      if (filterAction) params.set('action', filterAction);

      const res = await fetch(`/api/audit-log?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setLogs(data.logs);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterModule, filterAction]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const modules = [...new Set(logs.map((l) => l.module))].sort();

  return (
    <div style={{ padding: '2rem', maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 600, color: '#1E3A5F', marginBottom: 4 }}>Audit Log</h1>
      <p style={{ color: '#6B7280', marginBottom: 24, fontSize: 14 }}>
        Track all create, update, and delete actions across the system.
      </p>

      <Card style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12, marginBottom: 16 }}>
        <CardContent style={{ padding: '12px 16px' }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search style={{ position: 'absolute', left: 10, top: 10, width: 16, height: 16, color: '#9CA3AF' }} />
              <Input
                placeholder="Search by username..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                style={{ paddingLeft: 32 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Filter style={{ width: 14, height: 14, color: '#9CA3AF' }} />
              <select
                value={filterModule}
                onChange={(e) => { setFilterModule(e.target.value); setPage(1); }}
                style={{
                  padding: '8px 12px', borderRadius: 8, border: '1px solid #E5E7EB',
                  fontSize: 13, color: '#374151', background: '#fff',
                }}
              >
                <option value="">All modules</option>
                {modules.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <select
                value={filterAction}
                onChange={(e) => { setFilterAction(e.target.value); setPage(1); }}
                style={{
                  padding: '8px 12px', borderRadius: 8, border: '1px solid #E5E7EB',
                  fontSize: 13, color: '#374151', background: '#fff',
                }}
              >
                <option value="">All actions</option>
                <option value="CREATE">Create</option>
                <option value="UPDATE">Update</option>
                <option value="DELETE">Delete</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12 }}>
        <CardHeader style={{ padding: '16px 20px', borderBottom: '1px solid #F3F4F6' }}>
          <CardTitle style={{ fontSize: 15, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
            <History style={{ width: 18, height: 18, color: '#007AFF' }} />
            Activity ({total} entries)
          </CardTitle>
        </CardHeader>
        <CardContent style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9CA3AF' }}>Loading...</div>
          ) : logs.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9CA3AF' }}>No audit entries found</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#6B7280', fontWeight: 500 }}>Date & time</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#6B7280', fontWeight: 500 }}>User</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#6B7280', fontWeight: 500 }}>Action</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#6B7280', fontWeight: 500 }}>Module</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#6B7280', fontWeight: 500 }}>Reference</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#6B7280', fontWeight: 500 }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #F9FAFB' }}>
                    <td style={{ padding: '10px 16px', color: '#6B7280', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {formatDate(log.createdAt)}
                    </td>
                    <td style={{ padding: '10px 16px', fontWeight: 500, color: '#1E3A5F' }}>{log.username}</td>
                    <td style={{ padding: '10px 16px' }}>
                      <span style={{
                        backgroundColor: ACTION_STYLES[log.action]?.bg || '#F3F4F6',
                        color: ACTION_STYLES[log.action]?.color || '#374151',
                        padding: '2px 10px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                        display: 'inline-block',
                      }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: '10px 16px', color: '#374151' }}>{log.module}</td>
                    <td style={{ padding: '10px 16px', color: '#6B7280', fontFamily: 'monospace', fontSize: 12 }}>
                      {log.recordRef || log.recordId || '—'}
                    </td>
                    <td style={{ padding: '10px 16px', color: '#6B7280', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.details || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {totalPages > 1 && (
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '12px 16px', borderTop: '1px solid #F3F4F6',
            }}>
              <span style={{ fontSize: 13, color: '#6B7280' }}>
                Page {page} of {totalPages}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft style={{ width: 16, height: 16 }} /> Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight style={{ width: 16, height: 16 }} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
