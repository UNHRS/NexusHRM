import { Clock, Plane, UserCheck, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Person } from '@/components/ui/Avatar';
import { ButtonLink } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Panel } from '@/components/ui/Panel';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAttendance } from '@/features/attendance/api';
import { useEmployees } from '@/features/employees/api';
import { usePendingLeave } from '@/features/leave/api';
import { formatTime, today } from '@/lib/dates';
import type { Attendance, Employee } from '@/lib/types';
import { NoticePanels } from './NoticePanels';
import { PendingLeavePanel } from './PendingLeavePanel';

type TeamMember = Employee & { attendance?: Attendance };

const columns: Column<TeamMember>[] = [
  { key: 'employee', header: 'Employee', cell: (row) => <Person name={row.fullName} detail={row.designation} /> },
  { key: 'status', header: 'Status', cell: (row) => (row.attendance ? <StatusBadge status={row.attendance.status} /> : <span className="whitespace-nowrap text-muted">Not checked in</span>) },
  { key: 'checkIn', header: 'Check-in', cell: (row) => formatTime(row.attendance?.checkIn ?? null), numeric: true, align: 'right' },
  { key: 'checkOut', header: 'Check-out', cell: (row) => formatTime(row.attendance?.checkOut ?? null), numeric: true, align: 'right' }
];

export default function ManagerDashboardPage() {
  const team = useEmployees();
  const attendance = useAttendance('team', { from: today(), to: today() });
  const pending = usePendingLeave();

  const byEmployee = new Map(attendance.data?.map((row) => [row.employeeId, row]));
  const members = attendance.data && team.data?.map((employee) => ({ ...employee, attendance: byEmployee.get(employee.id) }));
  const query = {
    isPending: team.isPending || attendance.isPending,
    error: team.error ?? attendance.error,
    refetch: () => Promise.all([team.refetch(), attendance.refetch()])
  };

  return (
    <div data-testid="manager-dashboard">
      <PageHeader title="Team overview" description="Your direct reports today." />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Team size" icon={Users} value={team.data?.length} detail="Direct reports" />
        <StatCard label="In today" icon={UserCheck} value={attendance.data?.filter((row) => row.checkIn).length} detail="Checked in" />
        <StatCard label="Late" icon={Clock} value={attendance.data?.filter((row) => row.status === 'LATE').length} detail="Today" />
        <StatCard label="Pending leave" icon={Plane} value={pending.data?.length} detail="Waiting for you" />
      </div>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Today"
          flush
          action={
            <ButtonLink to="/manager/team-attendance" variant="secondary" size="sm">
              Full history
            </ButtonLink>
          }
        >
          <DataTable caption="Team attendance today" testId="manager-attendance-summary" columns={columns} rows={members} query={query} empty={<EmptyState title="Nobody reports to you yet" description="HR assigns people to a manager in their employee record." />} />
        </Panel>
        <PendingLeavePanel />
      </div>
      <div className="mt-6">
        <NoticePanels />
      </div>
    </div>
  );
}
