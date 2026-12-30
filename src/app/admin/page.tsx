'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Map as MapIcon,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { Navbar, NavUser } from '@/components/ui/Navbar';
import { StatusBadge, SeverityBadge, CategoryBadge } from '@/components/ui/Badge';
import DynamicCivicMap from '@/components/map/DynamicCivicMap';

interface AdminReport {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  priority: string;
  status: string;
  latitude: number;
  longitude: number;
  address: string;
  photoUrl: string | null;
  completionPhotoUrl: string | null;
  completionNotes: string | null;
  urgencyScore: number;
  isDuplicateFlag: boolean;
  aiReasoning: string | null;
  reporter: { id: string; name: string };
  assignedTo: { id: string; name: string; department: string | null } | null;
}

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: 'CITIZEN' | 'STAFF' | 'ADMIN';
  department: string | null;
  active: boolean;
  _count?: { reportedIssues: number; assignedTasks: number };
}

interface AnalyticsData {
  summary: {
    totalReports: number;
    openCount: number;
    resolvedCount: number;
    pendingVerification: number;
    duplicateFlaggedCount: number;
    avgResolutionHours: number;
  };
  byCategory: Record<string, number>;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  staffWorkload: Array<{
    id: string;
    name: string;
    department: string | null;
    active: boolean;
    activeCount: number;
    completedCount: number;
  }>;
  hotspots: Array<{
    id: string;
    centerLat: number;
    centerLng: number;
    count: number;
    topCategory: string;
    avgUrgency: number;
  }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);
  const [tab, setTab] = useState<'incidents' | 'map' | 'analytics' | 'users'>('incidents');
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Triage modal state
  const [editingReport, setEditingReport] = useState<AdminReport | null>(null);
  const [assignId, setAssignId] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editSeverity, setEditSeverity] = useState('');
  const [editNote, setEditNote] = useState('');
  const [savingReport, setSavingReport] = useState(false);

  // New user form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'STAFF' | 'ADMIN'>('STAFF');
  const [newDept, setNewDept] = useState('Roads & Bridges');
  const [userMsg, setUserMsg] = useState('');

  const loadAll = useCallback(async () => {
    const params = new URLSearchParams({ limit: '100' });
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (categoryFilter !== 'ALL') params.set('category', categoryFilter);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());

    const [repRes, usrRes, anaRes] = await Promise.all([
      fetch(`/api/reports?${params.toString()}`),
      fetch('/api/admin/users'),
      fetch('/api/admin/analytics'),
    ]);

    if (repRes.ok) {
      const d = await repRes.json();
      setReports(d.items || []);
    }
    if (usrRes.ok) {
      const d = await usrRes.json();
      setUsers(d.users || []);
    }
    if (anaRes.ok) {
      const d = await anaRes.json();
      setAnalytics(d);
    }
  }, [statusFilter, categoryFilter, searchQuery]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.user) {
          router.push('/login');
          return;
        }
        if (data.user.role !== 'ADMIN') {
          router.push(data.user.role === 'STAFF' ? '/staff' : '/citizen');
          return;
        }
        setUser(data.user);
        loadAll();
      })
      .catch(() => router.push('/login'));
  }, [router, loadAll]);

  function openModal(r: AdminReport) {
    setEditingReport(r);
    setAssignId(r.assignedTo?.id || '');
    setEditStatus(r.status);
    setEditPriority(r.priority);
    setEditSeverity(r.severity);
    setEditNote('');
  }

  async function saveTriage(e: React.FormEvent) {
    e.preventDefault();
    if (!editingReport) return;
    setSavingReport(true);
    try {
      const res = await fetch(`/api/reports/${editingReport.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignedToId: assignId || null,
          status: editStatus,
          priority: editPriority,
          severity: editSeverity,
          note: editNote || undefined,
        }),
      });
      if (res.ok) {
        setEditingReport(null);
        await loadAll();
      }
    } finally {
      setSavingReport(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setUserMsg('');
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        department: newDept,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setUserMsg(`Created ${data.user.role} account for ${data.user.name}.`);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      loadAll();
    } else {
      setUserMsg(data.error || 'Failed to create user');
    }
  }

  async function toggleUserActive(u: StaffUser) {
    await fetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !u.active }),
    });
    loadAll();
  }

  const staffOptions = users.filter((u) => u.role === 'STAFF' && u.active);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Operations Administration Center</h1>
            <p className="text-sm text-slate-600">
              AI-assisted incident triage, crew dispatch, completion verification, and SLA analytics.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {[
              { id: 'incidents', label: 'Incidents', icon: Shield },
              { id: 'map', label: 'Map & Hotspots', icon: MapIcon },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'users', label: 'Staff & Users', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    tab === item.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* KPI Cards */}
        {analytics && (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Total Reports</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {analytics.summary.totalReports}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Open Incidents</div>
              <div className="mt-1 text-2xl font-bold text-amber-600">
                {analytics.summary.openCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Pending Verification</div>
              <div className="mt-1 text-2xl font-bold text-purple-600">
                {analytics.summary.pendingVerification}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Verified Resolved</div>
              <div className="mt-1 text-2xl font-bold text-emerald-600">
                {analytics.summary.resolvedCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm col-span-2 lg:col-span-1">
              <div className="text-xs font-medium text-slate-500">Avg Resolution</div>
              <div className="mt-1 text-2xl font-bold text-indigo-600">
                {analytics.summary.avgResolutionHours}h
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: INCIDENTS */}
        {tab === 'incidents' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket, title, or address..."
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">SUBMITTED</option>
                <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
                <option value="ASSIGNED">ASSIGNED</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="COMPLETED_PENDING_VERIFICATION">PENDING VERIFICATION</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
                <option value="DUPLICATE">DUPLICATE</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="ALL">All Categories</option>
                <option value="POTHOLE">POTHOLE</option>
                <option value="STREETLIGHT">STREETLIGHT</option>
                <option value="WATER_LEAK">WATER LEAK</option>
                <option value="GARBAGE">GARBAGE</option>
                <option value="SIDEWALK">SIDEWALK</option>
                <option value="TRAFFIC_SIGNAL">TRAFFIC SIGNAL</option>
                <option value="GRAFFITI">GRAFFITI</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Incident</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Assigned Crew</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-600 whitespace-nowrap">
                        <Link href={`/reports/${r.id}`} className="hover:underline">
                          {r.ticketNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{r.title}</div>
                        <div className="text-xs text-slate-500">{r.address}</div>
                        {r.isDuplicateFlag && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                            <AlertCircle className="h-3 w-3" /> Potential duplicate
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <CategoryBadge category={r.category} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <SeverityBadge severity={r.severity} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                        {r.assignedTo ? r.assignedTo.name : <span className="text-slate-400">Unassigned</span>}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openModal(r)}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: MAP & HOTSPOTS */}
        {tab === 'map' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Citywide Incidents & AI Hotspot Clusters
              </h2>
              <DynamicCivicMap
                reports={reports}
                hotspots={analytics?.hotspots || []}
                heightClass="h-[500px]"
              />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Activity className="h-4 w-4 text-rose-600" />
                Geographic Concentrations
              </h2>
              {analytics?.hotspots.length === 0 ? (
                <p className="text-xs text-slate-500">No active hotspot clusters detected.</p>
              ) : (
                analytics?.hotspots.map((h) => (
                  <div key={h.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{h.count} Open Incident(s)</span>
                      <span className="text-rose-600">Urgency {h.avgUrgency}/100</span>
                    </div>
                    <div className="mt-1 text-slate-600">
                      Primary: {h.topCategory.replaceAll('_', ' ')}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {h.centerLat}, {h.centerLng}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ANALYTICS */}
        {tab === 'analytics' && analytics && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-4">Incidents by Category</h2>
              <div className="space-y-3">
                {Object.entries(analytics.byCategory).map(([cat, count]) => {
                  const pct = Math.round(
                    (count / Math.max(1, analytics.summary.totalReports)) * 100
                  );
                  return (
                    <div key={cat}>
                      <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                        <span>{cat.replaceAll('_', ' ')}</span>
                        <span>
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Maintenance Staff Workload
              </h2>
              <div className="space-y-3">
                {analytics.staffWorkload.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-500">{s.department || 'General'}</div>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-amber-700 font-semibold">{s.activeCount} active</span>
                      <span className="text-emerald-700 font-semibold">
                        {s.completedCount} resolved
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: USERS & STAFF */}
        {tab === 'users' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Platform Users & Permissions
              </h2>
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Department</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4">
                        <div className="font-medium text-slate-900">{u.name}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-2.5 pr-4 text-xs font-semibold">{u.role}</td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600">{u.department || '—'}</td>
                      <td className="py-2.5 pr-4 text-xs">
                        {u.active ? (
                          <span className="text-emerald-600 font-semibold">Active</span>
                        ) : (
                          <span className="text-rose-600 font-semibold">Disabled</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleUserActive(u)}
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          {u.active ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-3">Add Staff / Admin</h2>
              {userMsg && (
                <div className="mb-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
                  {userMsg}
                </div>
              )}
              <form onSubmit={handleCreateUser} className="space-y-3 text-sm">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Temporary password (8+ chars)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'STAFF' | 'ADMIN')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="STAFF">Maintenance Staff</option>
                  <option value="ADMIN">Administrator</option>
                </select>
                <input
                  type="text"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  placeholder="Department"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Create Account
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* TRIAGE / VERIFICATION MODAL */}
      {editingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-indigo-600">
                  {editingReport.ticketNumber}
                </span>
                <h3 className="text-lg font-bold text-slate-900">{editingReport.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingReport(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editingReport.completionPhotoUrl && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <div className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Staff Completion Photo Evidence
                </div>
                <img
                  src={editingReport.completionPhotoUrl}
                  alt="Completion evidence"
                  className="h-40 w-full rounded-lg object-cover"
                />
                {editingReport.completionNotes && (
                  <p className="mt-2 text-xs text-slate-700">{editingReport.completionNotes}</p>
                )}
              </div>
            )}

            <form onSubmit={saveTriage} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block font-medium text-slate-700">Assign Maintenance Staff</label>
                <select
                  value={assignId}
                  onChange={(e) => setAssignId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="">Unassigned</option>
                  {staffOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.department || 'Field Crew'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="SUBMITTED">SUBMITTED</option>
                    <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
                    <option value="ASSIGNED">ASSIGNED</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="COMPLETED_PENDING_VERIFICATION">PENDING VERIFICATION</option>
                    <option value="RESOLVED">RESOLVED (Verified)</option>
                    <option value="CLOSED">CLOSED</option>
                    <option value="DUPLICATE">DUPLICATE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="LOW">LOW</option>
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Severity</label>
                  <select
                    value={editSeverity}
                    onChange={(e) => setEditSeverity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Admin Triage / Verification Note
                </label>
                <textarea
                  rows={2}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Optional audit note for status timeline..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReport(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReport}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingReport ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
