'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Megaphone, Plus, Power, Trash2 } from 'lucide-react';
import { TableSkeleton } from '@/components/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
  targetAll: boolean;
  targetCodes: string | null;
  active: boolean;
  startsAt: string;
  expiresAt: string | null;
  createdAt: string;
}

const TYPE_COLORS: Record<string, string> = {
  info: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  warning: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  maintenance: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
  update: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
};

export default function AnnouncementsPage() {
  const router = useRouter();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '', message: '', type: 'info',
    targetAll: true, targetCodes: '', expiresAt: '',
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/announcements');
      if (res.status === 401) { router.push('/super-admin/login'); return; }
      if (res.ok) setAnnouncements(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/super-admin/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title,
        message: form.message,
        type: form.type,
        targetAll: form.targetAll,
        targetCodes: form.targetAll ? null : form.targetCodes,
        expiresAt: form.expiresAt || null,
      }),
    });
    if (res.ok) {
      toast.success('Announcement created');
      setShowForm(false);
      setForm({ title: '', message: '', type: 'info', targetAll: true, targetCodes: '', expiresAt: '' });
      await load();
    } else {
      const data = await res.json();
      toast.error(data.error || 'Failed to create announcement');
    }
  }

  async function toggleActive(a: Announcement) {
    const res = await fetch('/api/super-admin/announcements', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: a.id, active: !a.active }),
    });
    if (res.ok) {
      toast.success(`Announcement ${a.active ? 'deactivated' : 'activated'}`);
      await load();
    } else { toast.error('Failed to update'); }
  }

  async function handleDelete(id: string) {
    const res = await fetch('/api/super-admin/announcements', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) { toast.success('Announcement deleted'); await load(); }
    else { toast.error('Failed to delete'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-foreground text-background flex items-center justify-center">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Announcements</h1>
            <p className="text-sm text-muted-foreground">Push maintenance notices and updates to tenants</p>
          </div>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : 'New Announcement'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>New Announcement</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Title *</Label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Scheduled Maintenance" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Type</Label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="update">Update</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Message *</Label>
                <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="System will be under maintenance on Sunday 10 PM - 2 AM IST..."
                  required rows={3}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs resize-y" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">Target</Label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-1.5 text-sm">
                      <input type="radio" checked={form.targetAll} onChange={() => setForm({ ...form, targetAll: true })} /> All Tenants
                    </label>
                    <label className="flex items-center gap-1.5 text-sm">
                      <input type="radio" checked={!form.targetAll} onChange={() => setForm({ ...form, targetAll: false })} /> Specific
                    </label>
                  </div>
                  {!form.targetAll && (
                    <Input value={form.targetCodes} onChange={(e) => setForm({ ...form, targetCodes: e.target.value.toUpperCase() })}
                      placeholder="APEX, BOLT, DELTA" className="font-mono" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Expires At (optional)</Label>
                  <Input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end"><Button type="submit">Publish</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={3} columns={6} />
          ) : announcements.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Megaphone className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No announcements</div>
              <div className="text-sm text-muted-foreground">Create your first announcement to notify tenants.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {announcements.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <div className="font-medium">{a.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1">{a.message}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={TYPE_COLORS[a.type] || ''}>
                        {a.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {a.targetAll ? 'All Tenants' : (
                        <span className="font-mono text-xs">{a.targetCodes}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={a.active ? 'outline' : 'secondary'}
                        className={a.active ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : ''}>
                        {a.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(a.createdAt).toLocaleDateString('en-IN')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => toggleActive(a)}
                          className={a.active ? 'text-destructive hover:text-destructive' : 'text-emerald-600 hover:text-emerald-600'}>
                          <Power className="w-3.5 h-3.5" />
                          {a.active ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(a.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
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
