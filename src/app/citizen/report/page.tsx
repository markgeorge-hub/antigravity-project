'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Sparkles, Upload, Crosshair, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { Navbar, NavUser } from '@/components/ui/Navbar';
import DynamicCivicMap from '@/components/map/DynamicCivicMap';

const CATEGORIES = [
  'POTHOLE',
  'STREETLIGHT',
  'WATER_LEAK',
  'GARBAGE',
  'SIDEWALK',
  'TRAFFIC_SIGNAL',
  'GRAFFITI',
  'OTHER',
];

const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

interface AIResult {
  category: string;
  confidence: number;
  severity: string;
  urgencyScore: number;
  suggestedPriority: string;
  reasoning: string;
  source: string;
  potentialDuplicates: Array<{
    id: string;
    ticketNumber: string;
    title: string;
    distanceMeters: number;
    status: string;
  }>;
}

export default function CreateReportPage() {
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(37.7752);
  const [longitude, setLongitude] = useState(-122.4185);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.user) router.push('/login');
        else setUser(data.user);
      })
      .catch(() => router.push('/login'));
  }, [router]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Image upload failed');
      } else {
        setPhotoUrl(data.url);
      }
    } catch {
      setError('Failed to upload image');
    } finally {
      setUploading(false);
    }
  }

  function handleUseGPS() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
      },
      () => setError('Unable to retrieve GPS coordinates; click the map to pin location.')
    );
  }

  async function handleRunAI() {
    if (title.trim().length < 3 || description.trim().length < 5) {
      setError('Enter a short title and description first so AI can analyze the issue.');
      return;
    }
    setAnalyzing(true);
    setError('');
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, latitude, longitude }),
      });
      const data = await res.json();
      if (res.ok) {
        setAiResult(data);
        if (!category) setCategory(data.category);
        if (!severity) setSeverity(data.severity);
      }
    } catch {
      setError('AI triage request failed');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category: category || undefined,
          severity: severity || undefined,
          latitude,
          longitude,
          address,
          photoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit report');
        setSubmitting(false);
        return;
      }
      router.push(`/reports/${data.report.id}`);
    } catch {
      setError('Network error submitting report');
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/citizen"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Citizen Portal
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">Report Infrastructure Issue</h1>
        <p className="mt-1 text-sm text-slate-600">
          Provide details, upload a photograph, and pinpoint the location on the map.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-slate-700">
                Issue Title
              </label>
              <input
                id="title"
                type="text"
                required
                minLength={5}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Deep pothole on 4th & Market"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="description"
                required
                minLength={10}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the hazard, size, and impact on traffic or pedestrians..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
              <div className="text-xs text-indigo-900">
                <span className="font-semibold">AI Triage Assistant:</span> Auto-detect category,
                severity, and nearby duplicates.
              </div>
              <button
                type="button"
                onClick={handleRunAI}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {analyzing ? 'Analyzing...' : 'Analyze'}
              </button>
            </div>

            {aiResult && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>
                    AI Suggestion ({aiResult.source === 'openai' ? 'OpenAI' : 'Heuristic Engine'})
                  </span>
                  <span className="text-indigo-600">
                    Urgency: {aiResult.urgencyScore}/100 ({Math.round(aiResult.confidence * 100)}%
                    conf.)
                  </span>
                </div>
                <p className="text-slate-600">{aiResult.reasoning}</p>
                {aiResult.potentialDuplicates.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      Possible Duplicate(s) Detected Nearby:
                    </div>
                    <ul className="mt-1 space-y-1">
                      {aiResult.potentialDuplicates.map((d) => (
                        <li key={d.id}>
                          <span className="font-mono font-semibold">{d.ticketNumber}</span> —{' '}
                          {d.title} ({d.distanceMeters}m away, {d.status})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                  Category (optional)
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Auto-detect via AI</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="severity" className="block text-sm font-medium text-slate-700">
                  Severity (optional)
                </label>
                <select
                  id="severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Auto-estimate via AI</option>
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Upload Photograph (JPEG, PNG, WebP · max 5MB)
              </label>
              <div className="mt-1 flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4" />
                  {uploading ? 'Uploading...' : 'Choose Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {photoUrl && (
                  <span className="text-xs font-medium text-emerald-600">Photo attached</span>
                )}
              </div>
              {photoUrl && (
                <img
                  src={photoUrl}
                  alt="Uploaded issue preview"
                  className="mt-3 h-36 w-full rounded-xl object-cover border border-slate-200"
                />
              )}
            </div>
          </div>

          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col">
            <div className="flex items-center justify-between">
              <label htmlFor="address" className="block text-sm font-medium text-slate-700">
                Street Address / Landmark
              </label>
              <button
                type="button"
                onClick={handleUseGPS}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <Crosshair className="h-3.5 w-3.5" />
                Use My GPS
              </button>
            </div>
            <input
              id="address"
              type="text"
              required
              minLength={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., 450 Market St, near 5th Ave"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />

            <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
              <div className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-200">
                Lat: <span className="font-mono font-semibold">{latitude}</span>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-200">
                Lng: <span className="font-mono font-semibold">{longitude}</span>
              </div>
            </div>

            <div className="flex-1">
              <p className="mb-2 text-xs text-slate-500">
                Click anywhere on the map to adjust the exact incident pin:
              </p>
              <DynamicCivicMap
                selectableLocation={{ lat: latitude, lng: longitude }}
                onSelectLocation={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
                heightClass="h-72"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Submitting Report...' : 'Submit Infrastructure Report'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
