import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { addDays, dateKey, todayDate } from '../src/utils/dates.js';
import { resolveStoredPath } from '../src/utils/documentStorage.js';
import { prisma } from '../src/utils/prisma.js';
import { call, login, startApi, stopApi } from './helpers.js';

const AASHA = 4;
const BIBEK = 5;
let admin, manager, otherManager, employee;

const inDays = (days) => dateKey(addDays(todayDate(), days));

function newEmployee(overrides) {
  return { fullName: 'Test Person', email: 'test.person@nexushrm.local', designation: 'Tester', joiningDate: '2026-01-05', departmentId: 1, ...overrides };
}

before(async () => {
  await startApi();
  [admin, manager, otherManager, employee] = await Promise.all(
    ['admin', 'manager.recruitment', 'manager.docs', 'employee.aasha'].map((username) => login(username))
  );
});
after(stopApi);

test('requests without a valid session are refused', async () => {
  assert.equal((await call(null, 'GET', '/employees')).status, 401);
  assert.equal((await call('nonsense', 'GET', '/employees')).status, 401);
});

test('repeated failed logins are rate limited for that username only', async () => {
  const attempt = () => call(null, 'POST', '/auth/login', { username: 'someone', password: 'wrong' });
  for (let count = 0; count < 10; count += 1) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
  assert.ok(await login('employee.bibek'));
});

test('bad ids, bad JSON shapes and missing records give clean errors', async () => {
  const badId = await call(admin, 'GET', '/employees/abc');
  assert.deepEqual([badId.status, badId.body.error], [400, 'Invalid id']);
  const missing = await call(admin, 'DELETE', '/holidays/9999');
  assert.deepEqual([missing.status, missing.body.error], [404, 'Record not found']);
  assert.equal((await call(admin, 'POST', '/employees', newEmployee({ joiningDate: 'yesterday' }))).status, 400);
  assert.equal((await call(admin, 'POST', '/holidays', { name: 'Impossible', date: '2026-02-30' })).status, 400);
});

test('managers cannot see salaries; employees see only their own record', async () => {
  const team = (await call(manager, 'GET', '/employees')).body;
  assert.ok(team.length > 0);
  assert.ok(team.every((row) => !('salaryStructure' in row)));
  assert.ok(!('salaryStructure' in (await call(manager, 'GET', `/employees/${AASHA}`)).body));
  assert.equal((await call(otherManager, 'GET', `/employees/${AASHA}`)).status, 403);
  assert.equal((await call(employee, 'GET', `/employees/${BIBEK}`)).status, 403);
  assert.ok((await call(employee, 'GET', `/employees/${AASHA}`)).body.salaryStructure);
});

test('employees can only change their own contact details', async () => {
  const { body } = await call(employee, 'PUT', `/employees/${AASHA}`, { phone: '9800000000', designation: 'CEO', role: 'ADMIN', basicSalary: 1 });
  assert.equal(body.phone, '9800000000');
  assert.notEqual(body.designation, 'CEO');
  assert.equal(body.user.role, 'EMPLOYEE');
  assert.equal(Number(body.salaryStructure.basicSalary), 65000);
});

test('creating an employee is all or nothing', async () => {
  const duplicateLogin = await call(admin, 'POST', '/employees', newEmployee({ username: 'admin', password: 'password123' }));
  assert.equal(duplicateLogin.status, 409);
  assert.equal(await prisma.employee.count({ where: { email: 'test.person@nexushrm.local' } }), 0);
  assert.equal((await call(admin, 'POST', '/employees', newEmployee({ username: 'no.password' }))).status, 400);
});

test('an employee with a salary, login, leave and announcement can be deleted', async () => {
  const input = newEmployee({ username: 'test.person', password: 'password123', role: 'ADMIN', basicSalary: 1000, allowances: 10 });
  const { body: created } = await call(admin, 'POST', '/employees', input);
  const token = await login('test.person');
  await call(token, 'POST', '/leave', { leaveType: 'SICK', startDate: inDays(3), endDate: inDays(3) });
  const { body: notice } = await call(token, 'POST', '/announcements', { title: 'Hello', body: 'From me' });

  assert.equal((await call(admin, 'DELETE', `/employees/${created.id}`)).status, 200);
  assert.equal(await prisma.user.count({ where: { employeeId: created.id } }), 0);
  const kept = await prisma.announcement.findUnique({ where: { id: notice.id } });
  assert.equal(kept.postedById, null);
});

test('a refused deletion leaves every record in place', async () => {
  const snapshot = () =>
    Promise.all([
      prisma.user.count({ where: { employeeId: AASHA } }),
      prisma.attendance.count({ where: { employeeId: AASHA } }),
      prisma.leaveRequest.count({ where: { employeeId: AASHA } })
    ]);
  const beforeDeletion = await snapshot();
  assert.equal((await call(admin, 'DELETE', `/employees/${AASHA}`)).status, 409); // has finalized payslips
  assert.deepEqual(await snapshot(), beforeDeletion);
});

test('admins cannot delete or demote themselves', async () => {
  assert.equal((await call(admin, 'DELETE', '/employees/1')).status, 409);
  assert.equal((await call(admin, 'PUT', '/employees/1', { role: 'EMPLOYEE' })).status, 409);
});

test('reporting lines cannot form a loop', async () => {
  assert.equal((await call(admin, 'PUT', '/employees/2', { managerId: 2 })).status, 400);
  assert.equal((await call(admin, 'PUT', '/employees/2', { managerId: AASHA })).status, 400);
});

test('salary fields can be updated independently', async () => {
  const { body } = await call(admin, 'PUT', `/employees/${BIBEK}`, { basicSalary: 61000 });
  assert.equal(Number(body.salaryStructure.basicSalary), 61000);
  // Gross pay has to fit its column, or one typo would stop payroll for everyone.
  assert.equal((await call(admin, 'PUT', `/employees/${BIBEK}`, { basicSalary: 99_999_999 })).status, 400);
  assert.equal(Number(body.salaryStructure.allowances), 7000);
});

test('a department in use cannot be deleted', async () => {
  const { status, body } = await call(admin, 'DELETE', '/departments/1');
  assert.equal(status, 409);
  assert.match(body.error, /employee/);
});

test('attendance: one check-in and one check-out a day', async () => {
  assert.equal((await call(employee, 'POST', '/attendance/check-out')).status, 400);
  assert.equal((await call(employee, 'POST', '/attendance/check-in')).status, 201);
  assert.equal((await call(employee, 'POST', '/attendance/check-in')).status, 409);
  assert.equal((await call(employee, 'POST', '/attendance/check-out')).status, 200);
  assert.equal((await call(employee, 'POST', '/attendance/check-out')).status, 409);
  const { body } = await call(employee, 'GET', `/attendance/me?from=${inDays(0)}&to=${inDays(0)}`);
  assert.equal(body.length, 1);
});

test('leave: no overlaps, decided once, by the right manager', async () => {
  const request = { leaveType: 'CASUAL', startDate: inDays(30), endDate: inDays(32) };
  const { status, body: leave } = await call(employee, 'POST', '/leave', request);
  assert.equal(status, 201);
  assert.equal((await call(employee, 'POST', '/leave', { ...request, startDate: inDays(32), endDate: inDays(33) })).status, 409);
  assert.equal((await call(employee, 'POST', '/leave', { ...request, endDate: inDays(29) })).status, 400);

  assert.equal((await call(employee, 'PATCH', `/leave/${leave.id}/approve`)).status, 403);
  assert.equal((await call(otherManager, 'PATCH', `/leave/${leave.id}/approve`)).status, 403);
  const decisions = await Promise.all([
    call(manager, 'PATCH', `/leave/${leave.id}/reject`, { note: 'Busy week' }),
    call(admin, 'PATCH', `/leave/${leave.id}/approve`)
  ]);
  assert.deepEqual(decisions.map((decision) => decision.status).sort(), [200, 409]);
  assert.equal(await prisma.auditLog.count({ where: { targetType: 'LeaveRequest', targetId: leave.id } }), 1);
});

test('payroll: draft can be regenerated, finalized run is locked', async () => {
  const today = todayDate();
  const period = { month: today.getUTCMonth() + 1, year: today.getUTCFullYear() };
  assert.equal((await call(admin, 'POST', '/payroll/generate', { month: 1, year: period.year + 1 })).status, 400);

  const { status, body: run } = await call(admin, 'POST', '/payroll/generate', period);
  assert.equal(status, 201);
  assert.equal(run.payslips.length, await prisma.employee.count());
  assert.equal((await call(admin, 'POST', '/payroll/generate', period)).status, 200);

  const visible = async () => (await call(employee, 'GET', '/payroll/me')).body.some((slip) => slip.payrollRunId === run.id);
  assert.equal(await visible(), false);
  assert.equal((await call(employee, 'GET', `/payroll/${run.id}/employee/${AASHA}`)).status, 404);

  assert.equal((await call(admin, 'PATCH', `/payroll/${run.id}/finalize`)).status, 200);
  assert.equal((await call(admin, 'PATCH', `/payroll/${run.id}/finalize`)).status, 409);
  assert.equal((await call(admin, 'POST', '/payroll/generate', period)).status, 409);
  assert.equal(await visible(), true);
});

test('documents: private, validated, and cleaned up', async () => {
  const form = (name, fields) => {
    const data = new FormData();
    data.append('file', new Blob(['hello']), name);
    Object.entries(fields).forEach(([key, value]) => data.append(key, value));
    return data;
  };
  const url = `/employees/${AASHA}/documents`;
  assert.equal((await call(admin, 'POST', '/employees/..%2F..%2Fescape/documents', form('a.pdf', { docType: 'OTHER' }))).status, 400);
  assert.equal((await call(admin, 'POST', '/employees/9999/documents', form('a.pdf', { docType: 'OTHER' }))).status, 404);
  assert.equal((await call(admin, 'POST', url, form('a.exe', { docType: 'OTHER' }))).status, 400);
  assert.equal((await call(admin, 'POST', url, form('a.pdf', { docType: 'NOPE' }))).status, 400);

  const { status, body: document } = await call(admin, 'POST', url, form('नागरिकता.pdf', { docType: 'CITIZENSHIP', expiryDate: inDays(10) }));
  assert.equal(status, 201);
  assert.equal(document.fileName, 'नागरिकता.pdf');
  assert.ok(!('filePath' in document));

  const { filePath } = await prisma.employeeDocument.findUnique({ where: { id: document.id } });
  assert.equal((await call(employee, 'GET', `/documents/${document.id}/download`)).body, 'hello');
  assert.equal((await call(manager, 'GET', `/documents/${document.id}/download`)).status, 403);
  assert.equal((await call(admin, 'GET', '/documents/expiring?days=30')).body.length, 1);
  assert.equal((await call(employee, 'DELETE', `/documents/${document.id}`)).status, 403);
  assert.equal((await call(admin, 'DELETE', `/documents/${document.id}`)).status, 200);
  assert.equal(existsSync(resolveStoredPath(filePath)), false);
});

test('announcements: scoped to a department and visible through their last day', async () => {
  const post = (data) => call(admin, 'POST', '/announcements', { title: 'Notice', body: 'Details', ...data });
  const { body: elsewhere } = await post({ departmentId: 2 });
  const { body: lastDay } = await post({ expiresAt: inDays(0) });
  const { body: expired } = await post({ expiresAt: inDays(-1) });
  const seen = (await call(employee, 'GET', '/announcements')).body.map((row) => row.id);
  assert.ok(!seen.includes(elsewhere.id));
  assert.ok(seen.includes(lastDay.id));
  assert.ok(!seen.includes(expired.id));
  assert.equal((await call(employee, 'POST', '/announcements', { title: 'Nope', body: 'Nope' })).status, 403);
});

test('recruitment: a partial update keeps the other fields', async () => {
  const candidate = (await call(manager, 'GET', '/recruitment/candidates')).body.find((row) => row.stage === 'INTERVIEW');
  const { body } = await call(manager, 'PUT', `/recruitment/candidates/${candidate.id}`, { notes: 'Updated' });
  assert.equal(body.stage, 'INTERVIEW');
  assert.equal((await call(admin, 'DELETE', `/recruitment/jobs/${candidate.jobOpeningId}`)).status, 200);
  assert.equal(await prisma.candidate.count({ where: { jobOpeningId: candidate.jobOpeningId } }), 0);
});

test('reports: company for admins, team for managers', async () => {
  const company = (await call(admin, 'GET', '/reports/overview')).body;
  const team = (await call(manager, 'GET', '/reports/overview')).body;
  assert.equal(company.scope, 'COMPANY');
  assert.equal(team.scope, 'TEAM');
  assert.equal(team.headcount, 3);
  assert.equal((await call(manager, 'GET', '/reports/payroll-trend')).status, 403);
  assert.equal((await call(employee, 'GET', '/reports/overview')).status, 403);
  assert.equal((await call(admin, 'GET', '/reports/payroll-trend?months=3')).body.length, 3);
  assert.equal((await call(admin, 'GET', '/reports/attendance-trend?months=3')).body.length, 3);
  assert.equal((await call(admin, 'GET', '/reports/leave-trend?months=13')).status, 400);
});

test('audit log: admins only, filterable, one entry per action', async () => {
  assert.equal((await call(manager, 'GET', '/audit-logs')).status, 403);
  const { body } = await call(admin, 'GET', `/audit-logs?targetType=PayrollRun&from=${inDays(0)}&to=${inDays(0)}`);
  assert.ok(body.total >= 3);
  assert.ok(body.items.every((item) => item.action === 'PAYROLL_FINALIZED'));
  assert.equal((await call(admin, 'GET', '/audit-logs?page=abc')).status, 400);
});
