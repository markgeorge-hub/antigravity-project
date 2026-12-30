import { NextResponse } from 'next/server';
import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { clusterHotspots } from '@/lib/ai';

export async function GET() {
  const auth = await requireRole([Role.ADMIN, Role.STAFF]);
  if (auth.errorResponse) return auth.errorResponse;

  const openReports = await prisma.report.findMany({
    where: { status: { notIn: ['RESOLVED', 'CLOSED', 'DUPLICATE'] } },
    select: {
      id: true,
      latitude: true,
      longitude: true,
      category: true,
      urgencyScore: true,
    },
  });

  const hotspots = clusterHotspots(openReports);
  return NextResponse.json({ hotspots });
}
