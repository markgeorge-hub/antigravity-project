import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { aiAnalyzeSchema } from '@/lib/validation';
import { analyzeInfrastructureIssue, detectPotentialDuplicates } from '@/lib/ai';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = aiAnalyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid AI input', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const { title, description, latitude, longitude } = parsed.data;
    const analysis = await analyzeInfrastructureIssue({ title, description });

    let potentialDuplicates: ReturnType<typeof detectPotentialDuplicates> = [];
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      const recentReports = await prisma.report.findMany({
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

      potentialDuplicates = detectPotentialDuplicates(
        { title, description, latitude, longitude },
        recentReports
      );
    }

    return NextResponse.json({
      ...analysis,
      potentialDuplicates,
    });
  } catch (error) {
    console.error('AI analyze error:', error);
    return NextResponse.json(
      { error: 'AI analysis failed', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
