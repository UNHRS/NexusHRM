import { addDays, DAY_MS, monthRange, todayDate } from '../utils/dates.js';
import { prisma } from '../utils/prisma.js';

/** The last `count` calendar months, oldest first, ending with the current one. */
export function recentMonths(count, today = todayDate()) {
  return Array.from({ length: count }, (_, index) => {
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (count - 1 - index), 1));
    const month = start.getUTCMonth() + 1;
    const year = start.getUTCFullYear();
    return { month, year, ...monthRange(month, year) };
  });
}

/** Turns Prisma groupBy rows into { [key]: count }. */
function countsBy(rows, field) {
  return Object.fromEntries(rows.map((row) => [row[field], row._count]));
}

export async function payrollTrend(months, departmentId) {
  const periods = recentMonths(months).map(({ month, year }) => ({ month, year }));
  const runs = await prisma.payrollRun.findMany({
    where: { status: 'FINALIZED', OR: periods },
    orderBy: [{ year: 'asc' }, { month: 'asc' }]
  });
  const totals = await prisma.payslip.groupBy({
    by: ['payrollRunId'],
    where: { payrollRunId: { in: runs.map((run) => run.id) }, employee: { departmentId } },
    _sum: { grossPay: true, totalDeductions: true, netPay: true },
    _count: true
  });
  const totalsByRun = new Map(totals.map((total) => [total.payrollRunId, total]));

  return runs.map(({ id, month, year }) => {
    const total = totalsByRun.get(id);
    return {
      month,
      year,
      totalGross: total?._sum.grossPay ?? 0,
      totalDeductions: total?._sum.totalDeductions ?? 0,
      totalNetPay: total?._sum.netPay ?? 0,
      employeeCount: total?._count ?? 0
    };
  });
}

/** Approved leave days per type and month, counted in calendar days. */
export async function leaveTrend(months, employeeWhere) {
  const periods = recentMonths(months);
  const leaves = await prisma.leaveRequest.findMany({
    where: {
      status: 'APPROVED',
      employee: employeeWhere,
      startDate: { lt: periods.at(-1).to },
      endDate: { gte: periods[0].from }
    },
    select: { leaveType: true, startDate: true, endDate: true }
  });

  return periods.flatMap(({ month, year, from, to }) => {
    const daysByType = {};
    for (const leave of leaves) {
      const start = Math.max(leave.startDate, from);
      const end = Math.min(addDays(leave.endDate, 1), to);
      if (end > start) daysByType[leave.leaveType] = (daysByType[leave.leaveType] ?? 0) + (end - start) / DAY_MS;
    }
    return Object.entries(daysByType).map(([leaveType, totalDays]) => ({ month, year, leaveType, totalDays }));
  });
}

export async function attendanceTrend(months, employeeWhere) {
  return Promise.all(
    recentMonths(months).map(async ({ month, year, from, to }) => {
      const rows = await prisma.attendance.groupBy({
        by: ['status'],
        where: { employee: employeeWhere, date: { gte: from, lt: to } },
        _count: true
      });
      const counts = countsBy(rows, 'status');
      const records = rows.reduce((total, row) => total + row._count, 0);
      const percent = (...statuses) =>
        records === 0 ? 0 : Math.round((statuses.reduce((sum, status) => sum + (counts[status] ?? 0), 0) / records) * 100);
      return {
        month,
        year,
        records,
        presentPct: percent('PRESENT', 'HALF_DAY'),
        latePct: percent('LATE'),
        absentPct: percent('ABSENT')
      };
    })
  );
}

/** Snapshot figures for the whole company, or for a manager's direct reports. */
export async function overview(managerId) {
  const team = managerId ? { managerId } : {};
  const ofTeam = { employee: team };
  const today = { ...ofTeam, date: todayDate() };

  const [headcount, departments, headcounts, checkedIn, todayStatus, attendance, leaveStatus, leaveType, openJobs, stages, jobs] =
    await Promise.all([
      prisma.employee.count({ where: team }),
      prisma.department.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
      prisma.employee.groupBy({ by: ['departmentId'], where: team, _count: true }),
      prisma.attendance.count({ where: { ...today, checkIn: { not: null } } }),
      prisma.attendance.groupBy({ by: ['status'], where: today, _count: true }),
      prisma.attendance.groupBy({ by: ['status'], where: ofTeam, _count: true }),
      prisma.leaveRequest.groupBy({ by: ['status'], where: ofTeam, _count: true }),
      prisma.leaveRequest.groupBy({ by: ['leaveType'], where: ofTeam, _count: true }),
      prisma.jobOpening.count({ where: { status: 'OPEN' } }),
      prisma.candidate.groupBy({ by: ['stage'], _count: true }),
      prisma.jobOpening.groupBy({ by: ['departmentId'], _count: true })
    ]);

  const headcountByDepartment = countsBy(headcounts, 'departmentId');
  const jobsByDepartment = countsBy(jobs, 'departmentId');
  const byName = (counts, { keepEmpty }) =>
    Object.fromEntries(
      departments.filter(({ id }) => keepEmpty || counts[id]).map(({ id, name }) => [name, counts[id] ?? 0])
    );
  const leaveCounts = countsBy(leaveStatus, 'status');

  return {
    scope: managerId ? 'TEAM' : 'COMPANY',
    headcount,
    departments: byName(headcountByDepartment, { keepEmpty: !managerId }),
    attendance: {
      todayPresent: checkedIn,
      todayTotal: headcount,
      todayStatus: countsBy(todayStatus, 'status'),
      status: countsBy(attendance, 'status')
    },
    leave: {
      pending: leaveCounts.PENDING ?? 0,
      approved: leaveCounts.APPROVED ?? 0,
      rejected: leaveCounts.REJECTED ?? 0,
      byType: countsBy(leaveType, 'leaveType')
    },
    recruitment: {
      openJobs,
      totalCandidates: stages.reduce((total, row) => total + row._count, 0),
      byStage: countsBy(stages, 'stage'),
      byDepartment: byName(jobsByDepartment, { keepEmpty: false })
    }
  };
}
