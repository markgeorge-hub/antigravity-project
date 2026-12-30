import { NextRequest, NextResponse } from 'next/server';
import { Prisma, ReportStatus, Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import { createReportSchema } from '@/lib/validation';
import { analyzeInfrastructureIssue, detectPotentialDuplicates } from '@/lib/ai';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);

  const status = searchParams.get('status');
  const category = searchParams.get('category');
  const priority = searchParams.get('priority');
  const search = searchParams.get('search')?.trim();
  const mine = searchParams.get('mine') === 'true';
  const assignedToMe = searchParams.get('assignedToMe') === 'true';
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 30)));

  const where: Prisma.ReportWhereInput = {};

  if (status && status !== 'ALL') {
    where.status = status as ReportStatus;
  }
  if (category && category !== 'ALL') {
    where.category = category as Prisma.EnumIssueCategoryFilter['equals'];
  }
  if (priority && priority !== 'ALL') {
    where.priority = priority as Prisma.EnumPriorityFilter['equals'];
  }
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
      { address: { contains: search } },
      { ticketNumber: { contains: search } },
    ];
  }

  if (mine) {
    if (!user) {
      return NextResponse.json({ error: 'Authentication required', code: 'UNAUTHORIZED' }, { status: 401 });
    }
    where.reporterId = user.id;
  }

  if (assignedToMe) {
    if (!user) {
      return NextResponse.json({ error: 'Authentication required', code: 'UNAUTHORIZED' }, { status: 401 });
    }
    where.assignedToId = user.id;
  }

  const [total, items] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      include: {
        reporter: { select: { id: true, name: true, role: true } },
        assignedTo: { select: { id: true, name: true, department: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({
    items,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid report payload', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const { title, description, category, severity, latitude, longitude, address, photoUrl } =
      parsed.data;

    const ai = await analyzeInfrastructureIssue({ title, description });

    const recentOpen = await prisma.report.findMany({
      where: { status: { notIn: ['CLOSED', 'DUPLICATE'] } },
      select: {
        id: true,
        ticketNumber: true,
        title: true,
        description: true,
        category: true,
        status: true,
        latitude: true,
        longitude: true,
      },
      take: 100,
      orderBy: { createdAt: 'desc' },
    });

    const duplicates = detectPotentialDuplicates(
      { title, description, latitude, longitude },
      recentOpen
    );

    const count = await prisma.report.count();
    const ticketNumber = `CP-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const report = await prisma.report.create({
      data: {
        ticketNumber,
        title,
        description,
        category: category || ai.category,
        severity: severity || ai.severity,
        priority: ai.suggestedPriority,
        status: ReportStatus.SUBMITTED,
        latitude,
        longitude,
        address,
        photoUrl: photoUrl || null,
        aiCategory: ai.category,
        aiConfidence: ai.confidence,
        aiReasoning: ai.reasoning,
        aiSource: ai.source,
        urgencyScore: ai.urgencyScore,
        isDuplicateFlag: duplicates.length > 0,
        duplicateOfId: duplicates[0]?.id ?? null,
        reporterId: auth.user.id,
        history: {
          create: {
            fromStatus: null,
            toStatus: ReportStatus.SUBMITTED,
            note: 'Report submitted by citizen.',
            changedById: auth.user.id,
          },
        },
      },
      include: {
        reporter: { select: { id: true, name: true } },
      },
    });

    // Notify admins of new submission
    const admins = await prisma.user.findMany({
      where: { role: Role.ADMIN, active: true },
      select: { id: true },
    });

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          reportId: report.id,
          title: `New ${report.severity} Report: ${report.ticketNumber}`,
          message: `${report.title} at ${report.address}${
            duplicates.length > 0 ? ' (Potential duplicate flagged)' : ''
          }`,
        })),
      });
    }

    return NextResponse.json(
      {
        report,
        aiAnalysis: ai,
        potentialDuplicates: duplicates,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create report error:', error);
    return NextResponse.json(
      { error: 'Failed to create report', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
