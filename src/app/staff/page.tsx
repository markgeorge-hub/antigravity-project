'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wrench, Upload, CheckCircle2, Clock } from 'lucide-react';
import { Navbar, NavUser } from '@/components/ui/Navbar';
import { StatusBadge, SeverityBadge, CategoryBadge } from '@/components/ui/Badge';
import DynamicCivicMap from '@/components/map/DynamicCivicMap';

interface StaffReport {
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
}

export default function StaffDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);
  const [tasks, setTasks] = useState<StaffReport[]>([]);
  const [selected, setSelected] = useState<StaffReport | null>(null);
  const [statusInput, setStatusInput] = useState('IN_PROGRESS');
  const [notesInput, setNotesInput] = useState('');
  const [completionPhotoUrl, setCompletionPhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    const res = await fetch('/api/reports?assignedToMe=true&limit=50');
    if (res.ok) {
      const data = await res.json();
      setTasks(data.items || []);
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.user) {
          router.push('/login');
          return;
        }
        if (data.user.role !== 'STAFF' && data.user.role !== 'ADMIN') {
          router.push('/citizen');
          return;
        }
        setUser(data.user);
        loadTasks();
      })
      .catch(() => router.push('/login'));
  }, [router, loadTasks]);

  function openTask(task: StaffReport) {
    setSelected(task);
    setStatusInput(
      task.status === 'ASSIGNED' || task.status === 'IN_PROGRESS'
        ? 'IN_PROGRESS'
        : 'COMPLETED_PENDING_VERIFICATION'
    );
    setNotesInput(task.completionNotes || '');
    setCompletionPhotoUrl(task.completionPhotoUrl);
    setMessage('');
    setError('');
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Upload failed');
      else setCompletionPhotoUrl(data.url);
    } catch {
      setError('Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function handleUpdateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch(`/api/reports/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusInput,
          completionNotes: notesInput,
          completionPhotoUrl,
          note: notesInput || `Updated status to ${statusInput}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Update failed');
      } else {
        setMessage('Task updated successfully.');
        await loadTasks();
        setSelected(data.report);
      }
    } catch {
      setError('Network error updating task');
    } finally {
      setSaving(false);
    }
  }

  const activeTasks = tasks.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Maintenance Crew Console</h1>
            <p className="text-sm text-slate-600">
              Manage assigned field repairs, update progress, and upload completion evidence.
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-sm">
              <span className="text-slate-500">Active Queue:</span>{' '}
              <span className="font-bold text-indigo-600">{activeTasks.length}</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-sm">
              <span className="text-slate-500">Total Assigned:</span>{' '}
              <span className="font-bold text-slate-900">{tasks.length}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Task List */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Assigned Field Tasks
            </h2>
            {tasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No tasks currently assigned to you.
              </div>
            ) : (
              tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openTask(t)}
                  className={`w-full text-left rounded-xl border p-4 shadow-sm transition-colors ${
                    selected?.id === t.id
                      ? 'border-indigo-500 bg-indigo-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-600">
                      {t.ticketNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <SeverityBadge severity={t.severity} />
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                  <div className="mt-2 font-semibold text-slate-900 text-sm">{t.title}</div>
                  <div className="mt-1 text-xs text-slate-500">{t.address}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <CategoryBadge category={t.category} />
                    <span className="text-[11px] text-slate-500">Priority: {t.priority}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Right Panel: Selected Task Editor + Map */}
          <div className="lg:col-span-7 space-y-6">
            {selected ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-600">
                      {selected.ticketNumber}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">{selected.title}</h2>
                  </div>
                  <Link
                    href={`/reports/${selected.id}`}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Full Audit View →
                  </Link>
                </div>

                <p className="mt-2 text-sm text-slate-600">{selected.description}</p>
                <p className="mt-1 text-xs text-slate-500">Location: {selected.address}</p>

                {selected.photoUrl && (
                  <div className="mt-4">
                    <span className="text-xs font-semibold text-slate-500">Reported Photo:</span>
                    <img
                      src={selected.photoUrl}
                      alt="Reported issue"
                      className="mt-1 h-40 w-full rounded-xl object-cover border border-slate-200"
                    />
                  </div>
                )}

                {error && (
                  <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {error}
                  </div>
                )}
                {message && (
                  <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    {message}
                  </div>
                )}

                <form onSubmit={handleUpdateTask} className="mt-5 space-y-4 border-t border-slate-100 pt-4">
                  <div>
                    <label htmlFor="task-status" className="block text-sm font-medium text-slate-700">
                      Task Status
                    </label>
                    <select
                      id="task-status"
                      value={statusInput}
                      onChange={(e) => setStatusInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="IN_PROGRESS">IN PROGRESS (Crew Working)</option>
                      <option value="COMPLETED_PENDING_VERIFICATION">
                        COMPLETED (Submit for Admin Verification)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="task-notes" className="block text-sm font-medium text-slate-700">
                      Field Repair Notes
                    </label>
                    <textarea
                      id="task-notes"
                      rows={3}
                      value={notesInput}
                      onChange={(e) => setNotesInput(e.target.value)}
                      placeholder="Document materials used, root cause, and repair verification..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Completion Verification Photo
                    </label>
                    <div className="mt-1 flex items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                        <Upload className="h-4 w-4" />
                        {uploading ? 'Uploading...' : 'Upload Completion Photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {completionPhotoUrl && (
                        <span className="text-xs font-medium text-emerald-600">Evidence ready</span>
                      )}
                    </div>
                    {completionPhotoUrl && (
                      <img
                        src={completionPhotoUrl}
                        alt="Completion verification"
                        className="mt-2 h-36 w-full rounded-xl object-cover border border-emerald-200"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Wrench className="h-4 w-4" />
                    {saving ? 'Saving Update...' : 'Save Field Update'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
                <Clock className="mx-auto h-7 w-7 text-slate-400 mb-2" />
                Select an assigned task on the left to update status or upload completion evidence.
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Assigned Incidents Map</h3>
              <DynamicCivicMap
                reports={tasks}
                onSelectReport={(id) => {
                  const found = tasks.find((t) => t.id === id);
                  if (found) openTask(found);
                }}
                heightClass="h-72"
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
