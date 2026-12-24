import { recordAudit } from '../utils/audit.js';
import { monthRange, todayDate } from '../utils/dates.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';
import { employeeSummary } from '../utils/selects.js';
import { calculatePayslip, workingDates } from './payslipCalculator.js';

const runInclude = {
  payslips: { include: { employee: { select: employeeSummary } }, orderBy: { employee: { fullName: 'asc' } } }
};

/** Calculates a payslip for everyone employed during the month. */
async function calculatePayslips(tx, month, year) {
  const { from, to } = monthRange(month, year);
  const today = todayDate();
  if (from > today) throw badRequest('Payroll cannot be generated for a future month');

  const inMonth = { gte: from, lt: to };
  const [employees, holidays] = await Promise.all([
    tx.employee.findMany({
      where: { joiningDate: { lt: to } },
      select: {
        id: true,
        fullName: true,
        salaryStructure: true,
        attendance: { where: { date: inMonth } },
        leaveRequests: { where: { status: 'APPROVED', startDate: { lt: to }, endDate: { gte: from } } }
      },
      orderBy: { fullName: 'asc' }
    }),
    tx.holiday.findMany({ where: { date: inMonth } })
  ]);

  if (employees.length === 0) throw badRequest('Nobody was employed in this month');
  const missingSalary = employees.filter((employee) => !employee.salaryStructure).map((employee) => employee.fullName);
  if (missingSalary.length > 0) throw badRequest(`Salary structure missing for: ${missingSalary.join(', ')}`);

  const dates = workingDates(month, year, holidays);
  if (dates.length === 0) throw badRequest('This month has no working days');

  return employees.map((employee) => ({
    employeeId: employee.id,
    ...calculatePayslip({
      salary: employee.salaryStructure,
      attendance: employee.attendance,
      leaves: employee.leaveRequests,
      dates,
      today
    })
  }));
}

/** Creates the month's draft run, or recalculates it. Finalized runs are locked. */
export function generatePayroll(month, year) {
  return prisma.$transaction(async (tx) => {
    // The write locks the run, so it cannot be finalized while being recalculated.
    const run = await tx.payrollRun.upsert({
      where: { month_year: { month, year } },
      update: { generatedAt: new Date() },
      create: { month, year },
      include: { _count: { select: { payslips: true } } }
    });
    if (run.status === 'FINALIZED') throw conflict('This payroll run is finalized and cannot be recalculated');

    const payslips = await calculatePayslips(tx, month, year);
    await tx.payslip.deleteMany({ where: { payrollRunId: run.id } });
    await tx.payslip.createMany({ data: payslips.map((payslip) => ({ ...payslip, payrollRunId: run.id })) });

    return {
      created: run._count.payslips === 0,
      run: await tx.payrollRun.findUnique({ where: { id: run.id }, include: runInclude })
    };
  });
}

export function finalizePayroll(id, actorId) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.payrollRun.updateMany({ where: { id, status: 'DRAFT' }, data: { status: 'FINALIZED' } });
    const run = await tx.payrollRun.findUnique({ where: { id }, include: runInclude });
    if (!run) throw notFound('Payroll run not found');
    if (count === 0) throw conflict('Payroll run is already finalized');

    await recordAudit(tx, {
      actorId,
      action: 'PAYROLL_FINALIZED',
      targetType: 'PayrollRun',
      targetId: id,
      metadata: { month: run.month, year: run.year }
    });
    return run;
  });
}

export async function listPayrollRuns() {
  const [runs, totals] = await Promise.all([
    prisma.payrollRun.findMany({
      include: { _count: { select: { payslips: true } } },
      orderBy: [{ year: 'desc' }, { month: 'desc' }]
    }),
    prisma.payslip.groupBy({ by: ['payrollRunId'], _sum: { netPay: true } })
  ]);
  const payoutByRun = new Map(totals.map((total) => [total.payrollRunId, total._sum.netPay]));
  return runs.map((run) => ({ ...run, totalPayout: payoutByRun.get(run.id) ?? 0 }));
}

export async function getPayrollRun(id) {
  const run = await prisma.payrollRun.findUnique({ where: { id }, include: runInclude });
  if (!run) throw notFound('Payroll run not found');
  return run;
}

/** Employees only ever see payslips from finalized runs. */
export function listOwnPayslips(employeeId) {
  return prisma.payslip.findMany({
    where: { employeeId, payrollRun: { status: 'FINALIZED' } },
    include: { payrollRun: true },
    orderBy: [{ payrollRun: { year: 'desc' } }, { payrollRun: { month: 'desc' } }]
  });
}

export async function getPayslip(payrollRunId, employeeId, { finalizedOnly }) {
  const payslip = await prisma.payslip.findFirst({
    where: { payrollRunId, employeeId, payrollRun: finalizedOnly ? { status: 'FINALIZED' } : undefined },
    include: { payrollRun: true, employee: { select: employeeSummary } }
  });
  if (!payslip) throw notFound('Payslip not found');
  return payslip;
}
