import { LogIn, LogOut } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useCheckIn, useCheckOut, useMonthAttendance } from '@/features/attendance/api';
import { MonthStrip } from '@/features/attendance/MonthStrip';
import { useUser } from '@/features/auth/session';
import { useHolidays } from '@/features/holidays/api';
import { useMyLeave } from '@/features/leave/api';
import { useMyPayslips } from '@/features/payroll/api';
import { countDays, currentMonth, formatDateRange, formatMonth, formatTime, hoursWorked, toDateInput, today } from '@/lib/dates';
import { formatEnum, formatMoney, plural } from '@/lib/format';
import type { Attendance } from '@/lib/types';
import { NoticePanels } from './NoticePanels';

const RECENT_LEAVE = 4;

export default function EmployeeDashboardPage() {
  const { employee } = useUser();
  const month = currentMonth();
  const attendance = useMonthAttendance('me', month);
  const holidays = useHolidays({ year: month.year });
  const record = attendance.data?.find((row) => toDateInput(row.date) === today());

  return (
    <div data-testid="employee-dashboard">
      <PageHeader title={`Hello, ${employee.fullName.split(' ')[0]}`} description="Your day, your month and anything new." />
      {attendance.error && !attendance.data ? (
        <Panel>
          <ErrorState error={attendance.error} onRetry={attendance.refetch} />
        </Panel>
      ) : (
        <Panel flush className="grid lg:grid-cols-[1fr_1.4fr] [&>div]:contents">
          <TodayCard record={record} loading={attendance.isPending} />
          <div className="border-t p-5 md:p-6 lg:border-l lg:border-t-0">
            <h2 className="mb-5 text-base font-semibold">{formatMonth(month)}</h2>
            <MonthStrip month={month} rows={attendance.data} holidays={holidays.data} />
          </div>
        </Panel>
      )}
      <div className="my-6 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <RecentLeave />
        <LatestPayslip />
      </div>
      <NoticePanels />
    </div>
  );
}

function describeDay(record: Attendance | undefined) {
  if (!record?.checkIn) return { title: 'Not checked in', help: 'Check in when you start work.' };
  if (!record.checkOut) return { title: 'Checked in', help: `Since ${formatTime(record.checkIn)}. Check out when you finish.` };
  return {
    title: 'Day complete',
    help: `${formatTime(record.checkIn)} to ${formatTime(record.checkOut)}, ${hoursWorked(record.checkIn, record.checkOut)} in total.`
  };
}

/** One prominent action: whichever comes next today. */
function TodayCard({ record, loading }: { record: Attendance | undefined; loading: boolean }) {
  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  const { title, help } = describeDay(record);
  return (
    <section className="flex flex-col p-5 md:p-6" aria-live="polite">
      <h2 className="text-base font-semibold">Today's attendance</h2>
      <div className="mt-4 flex flex-1 flex-col justify-center">
        {loading ? (
          <Skeleton className="h-9 w-48" />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[28px] font-bold leading-9 tracking-[-0.02em]" data-testid="attendance-state">
              {title}
            </p>
            {record && <StatusBadge status={record.status} />}
          </div>
        )}
        <p className="mt-1 text-muted">{loading ? '\u00a0' : help}</p>
      </div>
      <div className="mt-5 flex gap-2">
        <Button className="h-11 flex-1" icon={LogIn} loading={checkIn.isPending} disabled={loading || Boolean(record?.checkIn)} variant={record?.checkIn ? 'secondary' : 'primary'} onClick={() => checkIn.mutate()} data-testid="check-in-button">
          Check in
        </Button>
        <Button className="h-11 flex-1" icon={LogOut} loading={checkOut.isPending} disabled={!record?.checkIn || Boolean(record.checkOut)} variant={record?.checkIn && !record.checkOut ? 'primary' : 'secondary'} onClick={() => checkOut.mutate()} data-testid="check-out-button">
          Check out
        </Button>
      </div>
    </section>
  );
}

function RecentLeave() {
  const leave = useMyLeave();
  return (
    <Panel
      title="Leave requests"
      flush
      action={
        <ButtonLink to="/employee/leave" variant="secondary" size="sm">
          Request leave
        </ButtonLink>
      }
    >
      {leave.error && !leave.data ? (
        <ErrorState error={leave.error} onRetry={leave.refetch} />
      ) : leave.isPending ? (
        <Skeleton className="m-5 h-16" />
      ) : leave.data?.length ? (
        <ul className="divide-y">
          {leave.data.slice(0, RECENT_LEAVE).map((request) => (
            <li key={request.id} className="flex items-center justify-between gap-4 px-5 py-3">
              <div className="min-w-0">
                <div className="font-semibold">{formatDateRange(request.startDate, request.endDate)}</div>
                <div className="text-[13px] text-muted">
                  {formatEnum(request.leaveType)}, {plural(countDays(request.startDate, request.endDate), 'day')}
                </div>
              </div>
              <StatusBadge status={request.status} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No leave requested" description="Your requests and their decisions show up here." />
      )}
    </Panel>
  );
}

function LatestPayslip() {
  const payslips = useMyPayslips();
  const latest = payslips.data?.[0];
  return (
    <Panel
      title="Latest payslip"
      action={
        <ButtonLink to="/employee/payslips" variant="secondary" size="sm">
          All payslips
        </ButtonLink>
      }
    >
      {payslips.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : latest ? (
        <dl>
          <dt className="text-muted">{formatMonth(latest.payrollRun)}, net pay</dt>
          <dd className="numeric mt-1 text-2xl font-bold">{formatMoney(latest.netPay)}</dd>
          <dd className="mt-1 text-[13px] text-muted">
            {formatMoney(latest.grossPay)} gross, {formatMoney(latest.totalDeductions)} deducted
          </dd>
        </dl>
      ) : (
        <p className="py-2 text-muted">You have no finalized payslips yet.</p>
      )}
    </Panel>
  );
}
