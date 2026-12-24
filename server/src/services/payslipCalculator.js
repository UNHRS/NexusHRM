import { Prisma } from '@prisma/client';
import { dateKey, eachDate, monthRange } from '../utils/dates.js';

const { Decimal } = Prisma;

const SATURDAY = 6;
const FREE_LATE_DAYS = 3;
const LATE_PENALTY = 0.25; // of a day's pay, for each late day beyond the free ones

const WORKED_FRACTION = { PRESENT: 1, LATE: 1, HALF_DAY: 0.5, ABSENT: 0 };

const money = (value) => new Decimal(value).toDecimalPlaces(2);

/** Days the company works in a month: everything except Saturdays and holidays. */
export function workingDates(month, year, holidays) {
  const { from, to } = monthRange(month, year);
  const holidayKeys = new Set(holidays.map((holiday) => dateKey(holiday.date)));
  return eachDate(from, to).filter((date) => date.getUTCDay() !== SATURDAY && !holidayKeys.has(dateKey(date)));
}

/**
 * Counts present, unpaid and late days.
 *
 * A day without attendance is unpaid unless paid leave covers it. That includes
 * days before the joining date, which pro-rates a first month. Days that have
 * not finished yet are not treated as absences, so a mid-month draft is not
 * full of deductions for the future.
 */
export function summariseDays({ dates, attendance, leaves, today }) {
  const attendanceByDate = new Map(attendance.map((record) => [dateKey(record.date), record]));
  const isOnLeave = (date, isUnpaid) =>
    leaves.some((leave) => (leave.leaveType === 'UNPAID') === isUnpaid && date >= leave.startDate && date <= leave.endDate);

  let presentDays = 0;
  let unpaidDays = 0;
  let lateDays = 0;

  for (const date of dates) {
    const status = attendanceByDate.get(dateKey(date))?.status;
    const worked = WORKED_FRACTION[status] ?? 0;
    presentDays += worked;
    if (status === 'LATE') lateDays += 1;

    if (isOnLeave(date, false)) continue;
    if (isOnLeave(date, true)) unpaidDays += 1 - worked;
    else if (worked === 0 && (status === 'ABSENT' || date < today)) unpaidDays += 1;
  }

  return { presentDays, unpaidDays, lateDays };
}

export function calculatePayslip({ salary, dates, attendance, leaves, today }) {
  const { presentDays, unpaidDays, lateDays } = summariseDays({ dates, attendance, leaves, today });

  const grossPay = new Decimal(salary.basicSalary).plus(salary.allowances);
  const dailyRate = grossPay.dividedBy(dates.length);
  const penalisedLateDays = Math.max(0, lateDays - FREE_LATE_DAYS);
  const lateDeduction = dailyRate.times(penalisedLateDays).times(LATE_PENALTY);
  // Pay never goes below zero.
  const totalDeductions = Decimal.min(grossPay, dailyRate.times(unpaidDays).plus(lateDeduction));

  return {
    basicSalary: money(salary.basicSalary),
    allowances: money(salary.allowances),
    workingDays: dates.length,
    presentDays,
    unpaidLeaveDays: unpaidDays,
    lateDeduction: money(lateDeduction),
    grossPay: money(grossPay),
    totalDeductions: money(totalDeductions),
    netPay: money(grossPay).minus(money(totalDeductions))
  };
}
