import { NextRequest, NextResponse } from 'next/server';
import { Role } from '@prisma/client';
import { requireRole, hashPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createUserSchema } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const auth = await requireRole([Role.ADMIN]);
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const roleParam = searchParams.get('role');

  const users = await prisma.user.findMany({
    where: roleParam ? { role: roleParam as Role } : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: true,
      phone: true,
      active: true,
      createdAt: true,
      _count: {
        select: {
          reportedIssues: true,
          assignedTasks: true,
        },
      },
    },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole([Role.ADMIN]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid user data', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) {
      return NextResponse.json(
        { error: 'Email already registered', code: 'EMAIL_EXISTS' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        role: parsed.data.role,
        department: parsed.data.department || null,
        phone: parsed.data.phone || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        phone: true,
        active: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { error: 'Failed to create user', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
