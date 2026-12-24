import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { MonthPicker } from '@/components/ui/MonthPicker';
import { Panel } from '@/components/ui/Panel';
import { EmptyState } from '@/components/ui/States';
import { useHolidays } from '@/features/holidays/api';
import { currentMonth, formatMonth } from '@/lib/dates';
import { useMonthAttendance } from './api';
import { dateColumn, dayColumns } from './columns';
import { MonthStrip } from './MonthStrip';

const columns = [dateColumn, ...dayColumns];

export default function MyAttendancePage() {
  const [month, setMonth] = useState(currentMonth);
  const attendance = useMonthAttendance('me', month);
  const holidays = useHolidays({ year: month.year });

  return (
    <>
      <PageHeader title="My attendance" description="Your check-ins, hours and days off." actions={<MonthPicker value={month} onChange={setMonth} />} />
      <Panel className="mb-6">
        <MonthStrip month={month} rows={attendance.data} holidays={holidays.data} />
      </Panel>
      <Panel flush>
        <DataTable
          caption={`Attendance for ${formatMonth(month)}`}
          testId="attendance-table"
          columns={columns}
          rows={attendance.data}
          query={attendance}
          empty={<EmptyState title={`No attendance in ${formatMonth(month)}`} description="Days appear here once you check in." />}
        />
      </Panel>
    </>
  );
}
