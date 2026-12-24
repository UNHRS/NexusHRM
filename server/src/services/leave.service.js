import { recordAudit } from '../utils/audit.js';
import { dateKey } from '../utils/dates.js';
import { conflict, forbidden, notFound } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';
import { employeeSummary } from '../utils/selects.js';

const include = {
  employee: { select: { ...employeeSummary, managerId: true } },
  approver: { select: { id: true, fullName: true } }
};

export function listLeave(where, orderBy = { createdAt: 'desc' }) {
  return prisma.leaveRequest.findMany({ where, include, orderBy });
}

export function applyForLeave(employeeId, { leaveType, startDate, endDate, reason }) {
  return prisma.$transaction(async (tx) => {
    // Serialises requests from one employee so two overlapping ones cannot both pass the check.
    await tx.$queryRaw`SELECT "id" FROM "Employee" WHERE "id" = ${employeeId} FOR UPDATE`;

    const overlapping = await tx.leaveRequest.findFirst({
      where: { employeeId, status: { not: 'REJECTED' }, startDate: { lte: endDate }, endDate: { gte: startDate } }
    });
    if (overlapping) {
      throw conflict(
        `These dates overlap your ${overlapping.status.toLowerCase()} leave from ${dateKey(overlapping.startDate)} to ${dateKey(overlapping.endDate)}`
      );
    }
    return tx.leaveRequest.create({ data: { employeeId, leaveType, startDate, endDate, reason: reason || null }, include });
  });
}

/** Approves or rejects a pending request. A decision is final. */
export function decideLeave(id, { status, note }, user) {
  return prisma.$transaction(async (tx) => {
    const leave = await tx.leaveRequest.findUnique({ where: { id }, include });
    if (!leave) throw notFound('Leave request not found');
    if (user.role !== 'ADMIN' && leave.employee.managerId !== user.employeeId) throw forbidden();

    // Conditional on PENDING so that two simultaneous decisions cannot both win.
    const { count } = await tx.leaveRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: { status, approvedBy: user.employeeId, decisionNote: note || null, decidedAt: new Date() }
    });
    if (count === 0) throw conflict('This leave request has already been decided');

    await recordAudit(tx, {
      actorId: user.employeeId,
      action: status === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
      targetType: 'LeaveRequest',
      targetId: id,
      metadata: { employeeName: leave.employee.fullName, previousStatus: 'PENDING' }
    });
    return tx.leaveRequest.findUnique({ where: { id }, include });
  });
}
