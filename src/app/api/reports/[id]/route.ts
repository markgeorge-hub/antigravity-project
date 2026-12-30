import { NextRequest, NextResponse } from 'next/server';
import { ReportStatus, Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { updateReportSchema } from '@/lib/validation';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, department: true, email: true } },
      verifiedBy: { select: { id: true, name: true } },
      duplicateOf: { select: { id: true, ticketNumber: true, title: true, status: true } },
      history: {
        include: { changedBy: { select: { id: true, name: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!report) {
    return NextResponse.json({ error: 'Report not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ report });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const existing = await prisma.report.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Report not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  if (auth.user.role === Role.CITIZEN) {
    return NextResponse.json(
      { error: 'Citizens cannot modify triage or assignment status', code: 'FORBIDDEN' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update payload', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Staff permission checks
    if (auth.user.role === Role.STAFF) {
      if (existing.assignedToId !== auth.user.id) {
        return NextResponse.json(
          { error: 'You can only update tasks assigned to you', code: 'FORBIDDEN' },
          { status: 403 }
        );
      }
      if (data.assignedToId !== undefined || data.priority !== undefined || data.severity !== undefined) {
        return NextResponse.json(
          { error: 'Only administrators can reassign tasks or change priority/severity', code: 'FORBIDDEN' },
          { status: 403 }
        );
      }
      if (
        data.status &&
        data.status !== ReportStatus.IN_PROGRESS &&
        data.status !== ReportStatus.COMPLETED_PENDING_VERIFICATION
      ) {
        return NextResponse.json(
          { error: 'Staff can only set status to IN_PROGRESS or COMPLETED_PENDING_VERIFICATION', code: 'FORBIDDEN' },
          { status: 403 }
        );
      }
    }

    const nextStatus: ReportStatus =
      data.status ??
      (data.assignedToId && existing.status === ReportStatus.SUBMITTED
        ? ReportStatus.ASSIGNED
        : existing.status);

    const updatePayload: Record<string, unknown> = {};
    if (data.priority) updatePayload.priority = data.priority;
    if (data.severity) updatePayload.severity = data.severity;
    if (data.completionNotes !== undefined) updatePayload.completionNotes = data.completionNotes;
    if (data.completionPhotoUrl !== undefined) updatePayload.completionPhotoUrl = data.completionPhotoUrl;
    if (data.duplicateOfId !== undefined) {
      updatePayload.duplicateOfId = data.duplicateOfId;
      updatePayload.isDuplicateFlag = Boolean(data.duplicateOfId);
    }

    if (data.assignedToId !== undefined) {
      if (data.assignedToId) {
        const assignee = await prisma.user.findUnique({ where: { id: data.assignedToId } });
        if (!assignee || assignee.role !== Role.STAFF || !assignee.active) {
          return NextResponse.json(
            { error: 'Invalid or inactive staff assignee', code: 'INVALID_ASSIGNEE' },
            { status: 400 }
          );
        }
        updatePayload.assignedToId = data.assignedToId;
        updatePayload.assignedAt = new Date();
      } else {
        updatePayload.assignedToId = null;
        updatePayload.assignedAt = null;
      }
    }

    if (nextStatus !== existing.status) {
      updatePayload.status = nextStatus;
      if (nextStatus === ReportStatus.RESOLVED || nextStatus === ReportStatus.CLOSED) {
        updatePayload.resolvedAt = new Date();
        updatePayload.verifiedById = auth.user.id;
      }
    }

    const updated = await prisma.report.update({
      where: { id },
      data: updatePayload,
      include: {
        reporter: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true, department: true } },
        verifiedBy: { select: { id: true, name: true } },
      },
    });

    if (nextStatus !== existing.status || data.note || data.assignedToId) {
      await prisma.statusHistory.create({
        data: {
          reportId: id,
          fromStatus: existing.status,
          toStatus: nextStatus,
          note:
            data.note ||
            (data.assignedToId
              ? `Assigned to ${updated.assignedTo?.name || 'staff'}.`
              : `Status updated to ${nextStatus}.`),
          changedById: auth.user.id,
        },
      });
    }

    // Notifications
    const notificationsToCreate: Array<{
      userId: string;
      reportId: string;
      title: string;
      message: string;
    }> = [];

    if (nextStatus !== existing.status) {
      notificationsToCreate.push({
        userId: existing.reporterId,
        reportId: id,
        title: `Update on ${existing.ticketNumber}`,
        message: `Your report "${existing.title}" is now ${nextStatus.replaceAll('_', ' ')}.`,
      });
    }

    if (data.assignedToId && data.assignedToId !== existing.assignedToId) {
      notificationsToCreate.push({
        userId: data.assignedToId,
        reportId: id,
        title: `New Task Assigned: ${existing.ticketNumber}`,
        message: `You have been assigned "${existing.title}" at ${existing.address}.`,
      });
    }

    if (nextStatus === ReportStatus.COMPLETED_PENDING_VERIFICATION) {
      const admins = await prisma.user.findMany({
        where: { role: Role.ADMIN, active: true },
        select: { id: true },
      });
      admins.forEach((a) =>
        notificationsToCreate.push({
          userId: a.id,
          reportId: id,
          title: `Verification Needed: ${existing.ticketNumber}`,
          message: `${auth.user.name} submitted completion evidence for "${existing.title}".`,
        })
      );
    }

    if (notificationsToCreate.length > 0) {
      await prisma.notification.createMany({ data: notificationsToCreate });
    }

    return NextResponse.json({ report: updated });
  } catch (error) {
    console.error('Update report error:', error);
    return NextResponse.json(
      { error: 'Failed to update report', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
