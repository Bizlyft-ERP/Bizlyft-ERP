'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wrench, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export default function CustomerLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, companyCode, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Login failed'); return; }
      router.push('/');
      router.refresh();
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2 pb-2">
          <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center mx-auto shadow-xs">
            <Wrench className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Sign in to 53 ERP</h1>
          <p className="text-sm text-muted-foreground">
            Enter your username and company code suffix (e.g. <code className="font-mono text-xs">rahul@APEX</code>)
          </p>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="p-3 mb-4 rounded-lg bg-destructive/10 text-destructive text-sm text-center">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Username (or username@COMPANYCODE) *</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="rahul@APEX" required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Company Code Suffix (optional if included above)</Label>
              <Input value={companyCode} onChange={(e) => setCompanyCode(e.target.value.toUpperCase())} placeholder="APEX" className="font-mono uppercase" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Password *</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              <Lock className="w-4 h-4" />
              {loading ? 'Connecting...' : 'Sign In'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
