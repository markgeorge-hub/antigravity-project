import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.notification.count({
      where: { userId: auth.user.id, read: false },
    }),
  ]);

  return NextResponse.json({ items, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json().catch(() => ({}));
  if (body.all) {
    await prisma.notification.updateMany({
      where: { userId: auth.user.id, read: false },
      data: { read: true },
    });
  } else if (typeof body.id === 'string') {
    await prisma.notification.updateMany({
      where: { id: body.id, userId: auth.user.id },
      data: { read: true },
    });
  }

  return NextResponse.json({ ok: true });
}
