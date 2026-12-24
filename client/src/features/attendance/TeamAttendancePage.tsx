import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { MonthPicker } from '@/components/ui/MonthPicker';
import { Pagination } from '@/components/ui/Pagination';
import { Panel } from '@/components/ui/Panel';
import { EmptyState } from '@/components/ui/States';
import { FilterTabs } from '@/components/ui/Tabs';
import { useUser } from '@/features/auth/session';
import { currentMonth, formatMonth } from '@/lib/dates';
import { formatEnum } from '@/lib/format';
import type { AttendanceStatus } from '@/lib/types';
import { useMonthAttendance } from './api';
import { dateColumn, dayColumns, employeeColumn } from './columns';
import { attendanceStatuses, countByStatus } from './status';

const PAGE_SIZE = 25;
const columns = [employeeColumn, dateColumn, ...dayColumns];

/** Direct reports for a manager, the whole company for an admin. */
export default function TeamAttendancePage() {
  const isAdmin = useUser().role === 'ADMIN';
  const [month, setMonth] = useState(currentMonth);
  const [status, setStatus] = useState<AttendanceStatus | 'ALL'>('ALL');
  const [employeeId, setEmployeeId] = useState('');
  const [page, setPage] = useState(1);
  const attendance = useMonthAttendance(isAdmin ? 'all' : 'team', month);

  const people = [...new Map(attendance.data?.map((row) => [row.employeeId, row.employee.fullName]))].sort((a, b) => a[1].localeCompare(b[1]));
  const ofPerson = attendance.data?.filter((row) => !employeeId || row.employeeId === Number(employeeId));
  const visible = ofPerson?.filter((row) => status === 'ALL' || row.status === status);
  const counts = countByStatus(ofPerson);

  /** Any change of filter starts again from the first page. */
  function applying<Value>(setter: (value: Value) => void) {
    return (value: Value) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Attendance' : 'Team attendance'}
        description={isAdmin ? 'Every check-in across the company.' : 'Check-ins from the people who report to you.'}
        actions={<MonthPicker value={month} onChange={applying(setMonth)} />}
      />
      <Panel flush>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <FilterTabs
            label="Status"
            value={status}
            onChange={applying(setStatus)}
            options={[
              { value: 'ALL', label: 'All', count: ofPerson?.length },
              ...attendanceStatuses.map((value) => ({ value, label: formatEnum(value), count: counts[value] }))
            ]}
          />
          <select aria-label="Employee" className="control w-full sm:w-56" value={employeeId} onChange={(event) => applying(setEmployeeId)(event.target.value)}>
            <option value="">Everyone</option>
            {people.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <DataTable
          caption={`Attendance for ${formatMonth(month)}`}
          testId="team-attendance-table"
          columns={columns}
          rows={visible?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
          query={attendance}
          empty={<EmptyState title="No matching attendance" description={`Nothing recorded for these filters in ${formatMonth(month)}.`} />}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={visible?.length ?? 0} onChange={setPage} />
      </Panel>
    </>
  );
}
