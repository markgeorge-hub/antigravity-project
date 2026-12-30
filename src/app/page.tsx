import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Cpu, MapPin, ShieldCheck, Wrench } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/ui/Navbar';
import DynamicCivicMap from '@/components/map/DynamicCivicMap';

export default async function HomePage() {
  const user = await getCurrentUser();
  const [totalReports, resolvedCount, recentReports] = await Promise.all([
    prisma.report.count(),
    prisma.report.count({ where: { status: { in: ['RESOLVED', 'CLOSED'] } } }),
    prisma.report.findMany({
      take: 25,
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

  const primaryHref =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'STAFF'
      ? '/staff'
      : user?.role === 'CITIZEN'
      ? '/citizen'
      : '/register';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  <Cpu className="h-3.5 w-3.5" />
                  AI-Powered Municipal Infrastructure Operations
                </div>
                <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                  Report, triage, and resolve civic infrastructure faster.
                </h1>
                <p className="mt-4 text-lg text-slate-600 leading-relaxed">
                  CivicPulse connects residents, field maintenance crews, and city operations in one
                  closed-loop platform—with automated AI categorization, duplicate detection, GPS
                  mapping, and photo-verified repairs.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href={user ? primaryHref : '/citizen/report'}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                  >
                    {user ? 'Open Workspace' : 'Report an Issue'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Sign In to Portal
                  </Link>
                </div>

                <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-100 pt-6">
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{totalReports}</div>
                    <div className="text-xs font-medium text-slate-500">Tracked Incidents</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-emerald-600">{resolvedCount}</div>
                    <div className="text-xs font-medium text-slate-500">Verified Resolved</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-indigo-600">3 Roles</div>
                    <div className="text-xs font-medium text-slate-500">Citizen · Staff · Admin</div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-sm">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Live City Infrastructure Map
                  </span>
                  <span className="text-xs text-slate-500">{recentReports.length} active pins</span>
                </div>
                <DynamicCivicMap reports={recentReports} heightClass="h-[380px]" />
              </div>
            </div>
          </div>
        </section>

        {/* Three-Role Architecture */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              One unified platform for every civic stakeholder
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              End-to-end accountability from initial citizen photo submission to administrator
              closure verification.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <MapPin className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Citizens</h3>
              <p className="mt-2 text-sm text-slate-600">
                Pinpoint potholes, streetlight outages, or water leaks with GPS & photos. Get
                instant AI categorization and real-time status notifications.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Wrench className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Maintenance Crews</h3>
              <p className="mt-2 text-sm text-slate-600">
                View prioritized field assignments on an interactive map, log repair notes, and
                upload completion verification photos directly from the field.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Operations Admins</h3>
              <p className="mt-2 text-sm text-slate-600">
                Detect geographic hotspots, merge duplicate reports, dispatch staff, verify repair
                evidence, and monitor SLA resolution analytics.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>CivicPulse Infrastructure Management Platform</span>
          </div>
          <span>Built with Next.js, TypeScript, Prisma & OpenStreetMap</span>
        </div>
      </footer>
    </div>
  );
}
