import { NextResponse } from 'next/server';
import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { clusterHotspots } from '@/lib/ai';

export async function GET() {
  const auth = await requireRole([Role.ADMIN]);
  if (auth.errorResponse) return auth.errorResponse;

  const reports = await prisma.report.findMany({
    select: {
      id: true,
      category: true,
      status: true,
      priority: true,
      severity: true,
      latitude: true,
      longitude: true,
      urgencyScore: true,
      isDuplicateFlag: true,
      createdAt: true,
      resolvedAt: true,
      assignedToId: true,
    },
  });

  const staffUsers = await prisma.user.findMany({
    where: { role: Role.STAFF },
    select: {
      id: true,
      name: true,
      department: true,
      active: true,
    },
  });

  const totalReports = reports.length;
  const resolvedReports = reports.filter(
    (r) => r.status === 'RESOLVED' || r.status === 'CLOSED'
  );
  const openReports = reports.filter(
    (r) => r.status !== 'RESOLVED' && r.status !== 'CLOSED' && r.status !== 'DUPLICATE'
  );
  const pendingVerification = reports.filter(
    (r) => r.status === 'COMPLETED_PENDING_VERIFICATION'
  ).length;

  const resolutionHoursList = resolvedReports
    .filter((r) => r.resolvedAt)
    .map((r) => (r.resolvedAt!.getTime() - r.createdAt.getTime()) / (1000 * 60 * 60));

  const avgResolutionHours =
    resolutionHoursList.length > 0
      ? Number(
          (
            resolutionHoursList.reduce((sum, h) => sum + h, 0) / resolutionHoursList.length
          ).toFixed(1)
        )
      : 0;

  const byCategory: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  const byPriority: Record<string, number> = {};

  for (const r of reports) {
    byCategory[r.category] = (byCategory[r.category] || 0) + 1;
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    byPriority[r.priority] = (byPriority[r.priority] || 0) + 1;
  }

  const staffWorkload = staffUsers.map((s) => {
    const assigned = reports.filter((r) => r.assignedToId === s.id);
    const activeCount = assigned.filter(
      (r) => r.status !== 'RESOLVED' && r.status !== 'CLOSED'
    ).length;
    const completedCount = assigned.filter(
      (r) => r.status === 'RESOLVED' || r.status === 'CLOSED'
    ).length;
    return {
      ...s,
      activeCount,
      completedCount,
    };
  });

  const hotspots = clusterHotspots(openReports);

  return NextResponse.json({
    summary: {
      totalReports,
      openCount: openReports.length,
      resolvedCount: resolvedReports.length,
      pendingVerification,
      duplicateFlaggedCount: reports.filter((r) => r.isDuplicateFlag).length,
      avgResolutionHours,
    },
    byCategory,
    byStatus,
    byPriority,
    staffWorkload,
    hotspots,
  });
}
