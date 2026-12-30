import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Plus, MapPin, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/ui/Navbar';
import { StatusBadge, SeverityBadge, CategoryBadge } from '@/components/ui/Badge';
import DynamicCivicMap from '@/components/map/DynamicCivicMap';

export default async function CitizenDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [myReports, nearbyReports] = await Promise.all([
    prisma.report.findMany({
      where: { reporterId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        assignedTo: { select: { name: true, department: true } },
      },
    }),
    prisma.report.findMany({
      where: { status: { notIn: ['CLOSED', 'DUPLICATE'] } },
      take: 40,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        ticketNumber: true,
        title: true,
        category: true,
        status: true,
        severity: true,
        latitude: true,
        longitude: true,
        address: true,
      },
    }),
  ]);

  const openCount = myReports.filter(
    (r) => r.status !== 'RESOLVED' && r.status !== 'CLOSED' && r.status !== 'DUPLICATE'
  ).length;
  const resolvedCount = myReports.filter(
    (r) => r.status === 'RESOLVED' || r.status === 'CLOSED'
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Citizen Portal</h1>
            <p className="text-sm text-slate-600">
              Track your submitted reports and view active neighborhood infrastructure issues.
            </p>
          </div>
          <Link
            href="/citizen/report"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Report New Issue
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>My Total Reports</span>
              <MapPin className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{myReports.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Active / In Progress</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-600">{openCount}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Resolved & Verified</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-600">{resolvedCount}</div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* My Reports List */}
          <section className="lg:col-span-3 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">My Submitted Reports</h2>
            {myReports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <AlertTriangle className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">No reports submitted yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Spot a pothole, broken streetlight, or water leak? Submit your first report.
                </p>
                <Link
                  href="/citizen/report"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Report
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {myReports.map((r) => (
                  <Link
                    key={r.id}
                    href={`/reports/${r.id}`}
                    className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-indigo-600">
                        {r.ticketNumber}
                      </span>
                      <div className="flex items-center gap-2">
                        <SeverityBadge severity={r.severity} />
                        <StatusBadge status={r.status} />
                      </div>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">{r.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{r.description}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <CategoryBadge category={r.category} />
                        <span>{r.address}</span>
                      </div>
                      {r.assignedTo && (
                        <span className="text-indigo-600 font-medium">
                          Crew: {r.assignedTo.name}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Nearby Map */}
          <section className="lg:col-span-2 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Nearby Reported Issues</h2>
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <DynamicCivicMap reports={nearbyReports} heightClass="h-[440px]" />
              <p className="mt-2 text-xs text-slate-500">
                Showing {nearbyReports.length} open community reports. Click any pin for status.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
