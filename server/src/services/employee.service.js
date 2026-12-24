import bcrypt from 'bcrypt';
import { recordAudit } from '../utils/audit.js';
import { todayDate } from '../utils/dates.js';
import { removeEmployeeFiles } from '../utils/documentStorage.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';

const baseInclude = {
  department: true,
  manager: { select: { id: true, fullName: true } },
  user: { select: { username: true, role: true } }
};
const withSalary = { ...baseInclude, salaryStructure: true };

const PROFILE_FIELDS = ['fullName', 'email', 'phone', 'designation', 'joiningDate', 'departmentId', 'managerId'];

/** Copies the employee columns out of a validated body; undefined means "leave unchanged". */
function profileData(input) {
  return Object.fromEntries(PROFILE_FIELDS.map((field) => [field, input[field]]));
}

/** Admins see everyone, managers their direct reports, employees themselves. */
export function listEmployees(user) {
  const scope = {
    ADMIN: { where: {}, include: withSalary },
    // Salaries are confidential between HR and the employee.
    MANAGER: { where: { managerId: user.employeeId }, include: baseInclude },
    EMPLOYEE: { where: { id: user.employeeId }, include: withSalary }
  }[user.role];
  return prisma.employee.findMany({ ...scope, orderBy: { fullName: 'asc' } });
}

export async function getEmployee(id, { includeSalary }) {
  const employee = await prisma.employee.findUnique({ where: { id }, include: includeSalary ? withSalary : baseInclude });
  if (!employee) throw notFound('Employee not found');
  return employee;
}

export async function createEmployee(input, actorId) {
  const passwordHash = input.password && (await bcrypt.hash(input.password, 10));

  return prisma.$transaction(async (tx) => {
    const employee = await tx.employee.create({
      data: {
        ...profileData(input),
        user: input.username
          ? { create: { username: input.username, passwordHash, role: input.role ?? 'EMPLOYEE' } }
          : undefined,
        salaryStructure:
          input.basicSalary === undefined
            ? undefined
            : { create: { basicSalary: input.basicSalary, allowances: input.allowances ?? 0, effectiveFrom: todayDate() } }
      },
      include: withSalary
    });
    await recordAudit(tx, {
      actorId,
      action: 'EMPLOYEE_CREATED',
      targetType: 'Employee',
      targetId: employee.id,
      metadata: { employeeName: employee.fullName }
    });
    return employee;
  });
}

export async function updateEmployee(id, input, actorId) {
  const passwordHash = input.password && (await bcrypt.hash(input.password, 10));

  return prisma.$transaction(async (tx) => {
    const existing = await tx.employee.findUnique({ where: { id }, include: withSalary });
    if (!existing) throw notFound('Employee not found');

    if (id === actorId && input.role && input.role !== existing.user?.role) {
      throw conflict('You cannot change your own role');
    }
    if (input.managerId) await assertValidManager(tx, id, input.managerId);

    await tx.employee.update({ where: { id }, data: profileData(input) });
    await saveAccount(tx, existing, { ...input, passwordHash });
    await saveSalary(tx, existing, input);
    await recordAudit(tx, {
      actorId,
      action: 'EMPLOYEE_UPDATED',
      targetType: 'Employee',
      targetId: id,
      metadata: { employeeName: input.fullName ?? existing.fullName }
    });
    return tx.employee.findUnique({ where: { id }, include: withSalary });
  });
}

export async function deleteEmployee(id, actorId) {
  if (id === actorId) throw conflict('You cannot delete your own employee record');

  await prisma.$transaction(async (tx) => {
    const employee = await tx.employee.findUnique({ where: { id }, select: { fullName: true } });
    if (!employee) throw notFound('Employee not found');

    const finalizedPayslips = await tx.payslip.count({ where: { employeeId: id, payrollRun: { status: 'FINALIZED' } } });
    if (finalizedPayslips > 0) {
      throw conflict(`${employee.fullName} has finalized payslips, which must be kept, so this record cannot be deleted`);
    }

    // Everything else that belongs to the employee cascades in the database.
    await tx.payslip.deleteMany({ where: { employeeId: id } });
    await tx.employee.delete({ where: { id } });
    await recordAudit(tx, {
      actorId,
      action: 'EMPLOYEE_DELETED',
      targetType: 'Employee',
      targetId: id,
      metadata: { employeeName: employee.fullName }
    });
  });

  await removeEmployeeFiles(id);
}

/** Rejects a manager who is the employee, or who reports to them at any level. */
async function assertValidManager(tx, employeeId, managerId) {
  const visited = new Set();
  let currentId = managerId;
  while (currentId && !visited.has(currentId)) {
    if (currentId === employeeId) throw badRequest('An employee cannot report to themselves or to someone in their own team');
    visited.add(currentId);
    const current = await tx.employee.findUnique({ where: { id: currentId }, select: { managerId: true } });
    if (!current) throw badRequest('Manager not found');
    currentId = current.managerId;
  }
}

async function saveAccount(tx, employee, { username, passwordHash, role }) {
  if (employee.user) {
    if (username || passwordHash || role) {
      await tx.user.update({ where: { employeeId: employee.id }, data: { username, passwordHash, role } });
    }
    return;
  }
  if (!username && !passwordHash) return;
  if (!username || !passwordHash) throw badRequest('A new login needs both a username and a password');
  await tx.user.create({ data: { employeeId: employee.id, username, passwordHash, role: role ?? 'EMPLOYEE' } });
}

async function saveSalary(tx, employee, { basicSalary, allowances }) {
  if (basicSalary === undefined && allowances === undefined) return;
  if (employee.salaryStructure) {
    await tx.salaryStructure.update({ where: { employeeId: employee.id }, data: { basicSalary, allowances } });
    return;
  }
  if (basicSalary === undefined) throw badRequest('Enter a basic salary before adding allowances');
  await tx.salaryStructure.create({
    data: { employeeId: employee.id, basicSalary, allowances: allowances ?? 0, effectiveFrom: todayDate() }
  });
}
