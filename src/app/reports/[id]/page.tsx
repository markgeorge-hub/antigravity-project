import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Cpu, MapPin, User, Clock, CheckCircle2 } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/ui/Navbar';
import { StatusBadge, SeverityBadge, CategoryBadge } from '@/components/ui/Badge';
import DynamicCivicMap from '@/components/map/DynamicCivicMap';

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const { id } = await params;
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      reporter: { select: { name: true, email: true } },
      assignedTo: { select: { name: true, department: true } },
      verifiedBy: { select: { name: true } },
      duplicateOf: { select: { id: true, ticketNumber: true, title: true } },
      history: {
        include: { changedBy: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!report) notFound();

  const backHref =
    user.role === 'ADMIN' ? '/admin' : user.role === 'STAFF' ? '/staff' : '/citizen';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-mono font-bold text-indigo-700">
                {report.ticketNumber}
              </span>
              <CategoryBadge category={report.category} />
              <SeverityBadge severity={report.severity} />
            </div>
            <StatusBadge status={report.status} />
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900">{report.title}</h1>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">{report.description}</p>

          <div className="mt-4 flex flex-wrap gap-5 text-xs text-slate-500 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {report.address} ({report.latitude}, {report.longitude})
            </div>
            <div className="flex items-center gap-1.5">
              <User className="h-4 w-4 text-slate-400" />
              Reported by {report.reporter.name}
            </div>
            {report.assignedTo && (
              <div className="flex items-center gap-1.5 text-indigo-600 font-medium">
                Assigned to {report.assignedTo.name} ({report.assignedTo.department || 'Field Crew'})
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left 2 cols: Photos, AI, Timeline */}
          <div className="lg:col-span-2 space-y-6">
            {(report.photoUrl || report.completionPhotoUrl) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {report.photoUrl && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Citizen Evidence Photo
                    </h2>
                    <img
                      src={report.photoUrl}
                      alt="Reported issue"
                      className="h-56 w-full rounded-xl object-cover border border-slate-100"
                    />
                  </div>
                )}
                {report.completionPhotoUrl && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-4 shadow-sm">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Completion Verification Photo
                    </h2>
                    <img
                      src={report.completionPhotoUrl}
                      alt="Completed repair"
                      className="h-56 w-full rounded-xl object-cover border border-emerald-100"
                    />
                  </div>
                )}
              </div>
            )}

            {report.completionNotes && (
              <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">Maintenance Field Notes</h2>
                <p className="mt-1.5 text-sm text-slate-700">{report.completionNotes}</p>
                {report.verifiedBy && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    Verified by {report.verifiedBy.name}
                  </p>
                )}
              </div>
            )}

            {report.aiReasoning && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900">
                    <Cpu className="h-4 w-4 text-indigo-600" />
                    AI Intelligence Assessment
                  </div>
                  <span className="text-xs font-semibold text-indigo-700">
                    Urgency {report.urgencyScore}/100
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-indigo-900/80">{report.aiReasoning}</p>
                {report.duplicateOf && (
                  <p className="mt-2 text-xs font-medium text-amber-800">
                    Linked duplicate reference:{' '}
                    <Link
                      href={`/reports/${report.duplicateOf.id}`}
                      className="underline font-mono"
                    >
                      {report.duplicateOf.ticketNumber}
                    </Link>
                  </p>
                )}
              </div>
            )}

            {/* Status Timeline */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                Status & Audit Timeline
              </h2>
              <ol className="relative border-l border-slate-200 ml-2 space-y-5">
                {report.history.map((h) => (
                  <li key={h.id} className="ml-5">
                    <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-indigo-600" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={h.toStatus} />
                      <span className="text-xs text-slate-500">
                        by {h.changedBy.name} ({h.changedBy.role})
                      </span>
                    </div>
                    {h.note && <p className="mt-1 text-xs text-slate-700">{h.note}</p>}
                    <time className="mt-0.5 block text-[11px] text-slate-400">
                      {new Date(h.createdAt).toLocaleString()}
                    </time>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Right Col: Location Map */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Incident Location</h2>
              <DynamicCivicMap
                center={[report.latitude, report.longitude]}
                zoom={16}
                reports={[
                  {
                    id: report.id,
                    ticketNumber: report.ticketNumber,
                    title: report.title,
                    category: report.category,
                    status: report.status,
                    severity: report.severity,
                    latitude: report.latitude,
                    longitude: report.longitude,
                    address: report.address,
                  },
                ]}
                heightClass="h-80"
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
