import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/format';
import type { Payslip } from '@/lib/types';

function Line({ label, children, strong }: { label: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-6 py-2', strong && 'border-t font-semibold')}>
      <dt className={cn(!strong && 'text-muted')}>{label}</dt>
      <dd className="numeric whitespace-nowrap">{children}</dd>
    </div>
  );
}

/** How a payslip was worked out, in the order it is calculated. */
export function PayslipBreakdown({ payslip }: { payslip: Payslip }) {
  const absence = Number(payslip.totalDeductions) - Number(payslip.lateDeduction);
  return (
    <div>
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        <section>
          <h3 className="mb-1 font-semibold">Earnings</h3>
          <dl>
            <Line label="Basic salary">{formatMoney(payslip.basicSalary)}</Line>
            <Line label="Allowances">{formatMoney(payslip.allowances)}</Line>
            <Line label="Gross pay" strong>
              {formatMoney(payslip.grossPay)}
            </Line>
          </dl>
        </section>
        <section>
          <h3 className="mb-1 font-semibold">Deductions</h3>
          <dl>
            <Line label="Unpaid days">{formatMoney(Math.max(0, absence))}</Line>
            <Line label="Late arrivals">{formatMoney(payslip.lateDeduction)}</Line>
            <Line label="Total deductions" strong>
              {formatMoney(payslip.totalDeductions)}
            </Line>
          </dl>
        </section>
        <section className="sm:col-span-2">
          <h3 className="mb-1 font-semibold">Attendance</h3>
          <dl className="grid gap-x-10 sm:grid-cols-3">
            <Line label="Working days">{payslip.workingDays}</Line>
            <Line label="Present">{Number(payslip.presentDays)}</Line>
            <Line label="Unpaid">{Number(payslip.unpaidLeaveDays)}</Line>
          </dl>
        </section>
      </div>
      <dl className="mt-6 flex items-baseline justify-between gap-6 rounded-control bg-primary-soft px-4 py-3">
        <dt className="font-semibold">Net pay</dt>
        <dd className="numeric text-lg font-bold">{formatMoney(payslip.netPay)}</dd>
      </dl>
    </div>
  );
}
