'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Wrench, User } from 'lucide-react';
import { Navbar } from '@/components/ui/Navbar';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }

      const role = data.user?.role;
      if (role === 'ADMIN') router.push('/admin');
      else if (role === 'STAFF') router.push('/staff');
      else router.push('/citizen');
      router.refresh();
    } catch {
      setError('Network error while signing in');
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={null} />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Sign in to CivicPulse</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your Citizen, Maintenance Staff, or Operations Admin portal.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Quick Demo Accounts (Password: CivicPulse123!)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => submitLogin('alex.citizen@example.com', 'CivicPulse123!')}
                className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <User className="h-4 w-4 text-sky-600" />
                Citizen
              </button>
              <button
                type="button"
                onClick={() => submitLogin('marcus.roads@civicpulse.gov', 'CivicPulse123!')}
                className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Wrench className="h-4 w-4 text-amber-600" />
                Staff
              </button>
              <button
                type="button"
                onClick={() => submitLogin('admin@civicpulse.gov', 'CivicPulse123!')}
                className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Shield className="h-4 w-4 text-indigo-600" />
                Admin
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New resident?{' '}
            <Link href="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Create a citizen account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
