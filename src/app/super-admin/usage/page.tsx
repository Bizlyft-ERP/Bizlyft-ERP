'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Users, HardDrive, Server } from 'lucide-react';

interface TenantUsage {
  companyCode: string;
  companyName: string;
  totalApiCalls: number;
  peakActiveUsers: number;
  latestStorageKb: number;
}

export default function UsagePage() {
  const [data, setData] = useState<{ summary: TenantUsage[]; totalTenants: number } | null>(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    fetch(`/api/super-admin/usage?days=${days}`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setData(d); });
  }, [days]);

  const totalCalls = data?.summary.reduce((s, t) => s + t.totalApiCalls, 0) || 0;
  const totalUsers = data?.summary.reduce((s, t) => s + t.peakActiveUsers, 0) || 0;
  const totalStorageMb = data ? (data.summary.reduce((s, t) => s + t.latestStorageKb, 0) / 1024).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tenant Usage Analytics</h1>
          <p className="text-sm text-muted-foreground">Monitor API calls, active users, and storage across tenants.</p>
        </div>
        <div className="flex gap-1">
          {[7, 30, 90].map((d) => (
            <button key={d} onClick={() => setDays(d)} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${days === d ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center">
                <Server className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{data?.totalTenants || 0}</p>
                <p className="text-xs text-muted-foreground">Active Tenants</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-50 dark:bg-green-950 flex items-center justify-center">
                <Activity className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{totalCalls.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">API Calls ({days}d)</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 dark:bg-purple-950 flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{totalUsers}</p>
                <p className="text-xs text-muted-foreground">Peak Active Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-50 dark:bg-orange-950 flex items-center justify-center">
                <HardDrive className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{totalStorageMb} MB</p>
                <p className="text-xs text-muted-foreground">Total Storage</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Usage by Tenant</CardTitle></CardHeader>
        <CardContent>
          {!data || data.summary.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No usage data yet. Data is collected as tenants use the application.</p>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="bg-muted/50 text-left">
                  <th className="px-4 py-2.5 font-medium">Tenant</th>
                  <th className="px-4 py-2.5 font-medium text-right tabular-nums">API Calls</th>
                  <th className="px-4 py-2.5 font-medium text-right tabular-nums">Peak Users</th>
                  <th className="px-4 py-2.5 font-medium text-right tabular-nums">Storage</th>
                  <th className="px-4 py-2.5 font-medium">Activity</th>
                </tr></thead>
                <tbody>
                  {data.summary.map((t) => {
                    const maxCalls = Math.max(...data.summary.map((s) => s.totalApiCalls), 1);
                    const pct = (t.totalApiCalls / maxCalls) * 100;
                    return (
                      <tr key={t.companyCode} className="border-t">
                        <td className="px-4 py-3">
                          <div className="font-medium">{t.companyName}</div>
                          <div className="text-xs text-muted-foreground">{t.companyCode}</div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{t.totalApiCalls.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{t.peakActiveUsers}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{(t.latestStorageKb / 1024).toFixed(1)} MB</td>
                        <td className="px-4 py-3 w-40">
                          <div className="w-full bg-muted rounded-full h-2">
                            <div className="bg-primary rounded-full h-2 transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
