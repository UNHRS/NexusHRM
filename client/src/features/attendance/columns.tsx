import { Person } from '@/components/ui/Avatar';
import type { Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatTime, formatWeekday, hoursWorked } from '@/lib/dates';
import type { Attendance } from '@/lib/types';

export const employeeColumn: Column<Attendance> = {
  key: 'employee',
  header: 'Employee',
  cell: (row) => <Person name={row.employee.fullName} detail={row.employee.department.name} />
};

export const dateColumn: Column<Attendance> = {
  key: 'date',
  header: 'Date',
  cell: (row) => <span className="whitespace-nowrap font-medium">{formatWeekday(row.date)}</span>
};

export const dayColumns: Column<Attendance>[] = [
  { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  { key: 'checkIn', header: 'Check-in', cell: (row) => formatTime(row.checkIn), numeric: true, align: 'right' },
  { key: 'checkOut', header: 'Check-out', cell: (row) => formatTime(row.checkOut), numeric: true, align: 'right' },
  { key: 'hours', header: 'Hours', cell: (row) => hoursWorked(row.checkIn, row.checkOut), numeric: true, align: 'right' }
];
