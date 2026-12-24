import { cn } from '@/lib/cn';
import { datesOf, formatWeekday, isWeeklyOff, toDateInput, today, type Month } from '@/lib/dates';
import { formatEnum } from '@/lib/format';
import type { Attendance, Holiday } from '@/lib/types';
import { attendanceStatuses, countByStatus, statusColor } from './status';

interface MonthStripProps {
  month: Month;
  rows: Attendance[] | undefined;
  holidays?: Holiday[];
}

/** The whole month at a glance: one bar a day, taller when worked, coloured by status. */
export function MonthStrip({ month, rows, holidays = [] }: MonthStripProps) {
  const byDate = new Map(rows?.map((row) => [toDateInput(row.date), row.status]));
  const holidayByDate = new Map(holidays.map((holiday) => [toDateInput(holiday.date), holiday.name]));
  const counts = countByStatus(rows);

  return (
    <div>
      <ol className="flex h-16 items-end gap-[3px]" aria-label="Attendance by day">
        {datesOf(month).map((date) => {
          const status = byDate.get(date);
          const off = holidayByDate.get(date) ?? (isWeeklyOff(date) ? 'Weekly day off' : undefined);
          const description = status ? formatEnum(status) : (off ?? (date > today() ? 'Upcoming' : 'No record'));
          return (
            <li key={date} title={`${formatWeekday(date)}: ${description}`} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              <span className="sr-only">{`${formatWeekday(date)}: ${description}`}</span>
              <span
                aria-hidden
                className={cn(
                  'w-full rounded-[3px]',
                  status ? statusColor[status] : off ? 'bg-foreground/[0.06]' : 'bg-foreground/[0.14]',
                  status === 'ABSENT' ? 'h-1/4' : status === 'HALF_DAY' ? 'h-1/2' : status ? 'h-full' : 'h-1.5',
                  date === today() && 'ring-2 ring-primary ring-offset-2'
                )}
              />
            </li>
          );
        })}
      </ol>
      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
        {attendanceStatuses.map((status) => (
          <div key={status} className="flex items-center gap-2">
            <span aria-hidden className={cn('size-2.5 rounded-[3px]', statusColor[status])} />
            <dt className="text-muted">{formatEnum(status)}</dt>
            <dd className="numeric font-semibold">{counts[status]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
