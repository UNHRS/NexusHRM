import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculatePayslip, summariseDays, workingDates } from '../src/services/payslipCalculator.js';
import { isLateCheckIn, parseDateOnly, startOfLocalDay, todayDate } from '../src/utils/dates.js';

const day = parseDateOnly;
const AFTER_MONTH = day('2026-07-01');
// June 2026 has 30 days, 4 of them Saturdays.
const dates = workingDates(6, 2026, []);
const attend = (days, status = 'PRESENT') => days.map((date) => ({ date, status }));
const salary = { basicSalary: '24000', allowances: '2000' }; // 1000 a day over 26 days

function payslip(overrides) {
  return calculatePayslip({ salary, dates, attendance: attend(dates), leaves: [], today: AFTER_MONTH, ...overrides });
}

test('working days exclude Saturdays and holidays', () => {
  assert.equal(dates.length, 26);
  assert.equal(workingDates(6, 2026, [{ date: day('2026-06-01') }, { date: day('2026-06-06') }]).length, 25);
});

test('full attendance is paid in full', () => {
  assert.equal(String(payslip().netPay), '26000');
});

test('an unexplained absence costs a day of pay', () => {
  const result = payslip({ attendance: attend(dates.slice(1)) });
  assert.equal(result.unpaidLeaveDays, 1);
  assert.equal(String(result.netPay), '25000');
});

test('paid leave is not deducted, unpaid leave is', () => {
  const attendance = attend(dates.slice(2));
  const leave = (leaveType) => [{ leaveType, startDate: dates[0], endDate: dates[1] }];
  assert.equal(String(payslip({ attendance, leaves: leave('SICK') }).netPay), '26000');
  assert.equal(String(payslip({ attendance, leaves: leave('UNPAID') }).netPay), '24000');
});

test('a day worked during unpaid leave is paid', () => {
  const leaves = [{ leaveType: 'UNPAID', startDate: dates[0], endDate: dates[0] }];
  assert.equal(String(payslip({ leaves }).netPay), '26000');
});

test('three late days are free, each further one costs a quarter day', () => {
  const withLate = (count) => [...attend(dates.slice(0, count), 'LATE'), ...attend(dates.slice(count))];
  assert.equal(String(payslip({ attendance: withLate(3) }).lateDeduction), '0');
  assert.equal(String(payslip({ attendance: withLate(5) }).lateDeduction), '500');
});

test('days that have not happened yet are not absences', () => {
  const today = dates[10];
  const result = summariseDays({ dates, attendance: attend(dates.slice(0, 10)), leaves: [], today });
  assert.deepEqual(result, { presentDays: 10, unpaidDays: 0, lateDays: 0 });
});

test('net pay is never negative', () => {
  assert.equal(String(payslip({ attendance: [] }).netPay), '0');
});

test('"today" and "late" follow Nepal time, not UTC', () => {
  // 19:00 UTC is 00:45 the next day in Kathmandu.
  assert.equal(todayDate(new Date('2026-06-10T19:00:00Z')).toISOString(), '2026-06-11T00:00:00.000Z');
  assert.equal(startOfLocalDay(day('2026-06-11')).toISOString(), '2026-06-10T18:15:00.000Z');
  assert.equal(isLateCheckIn(new Date('2026-06-10T04:30:00Z')), false); // 10:15
  assert.equal(isLateCheckIn(new Date('2026-06-10T04:31:00Z')), true); // 10:16
});
