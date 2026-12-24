import { Banknote, Building2, CalendarCheck, Clock, FileWarning, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { BarList } from '@/components/ui/BarList';
import { ButtonLink } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { attendanceStatuses, statusColor } from '@/features/attendance/status';
import { useAuditLog } from '@/features/audit/api';
import { describeAction, describeTarget } from '@/features/audit/describe';
import { useExpiringDocuments } from '@/features/documents/api';
import { usePayrollRuns } from '@/features/payroll/api';
import { useOverview } from '@/features/reports/api';
import { formatMonth, formatTimestamp } from '@/lib/dates';
import { formatEnum, plural } from '@/lib/format';
import { FeedList } from './FeedList';
import { NoticePanels } from './NoticePanels';
import { PendingLeavePanel } from './PendingLeavePanel';

export default function AdminDashboardPage() {
  const overview = useOverview();
  const runs = usePayrollRuns();
  const expiring = useExpiringDocuments();
  const report = overview.data;
  const latestRun = runs.data?.[0];
  const attendanceRate = report && (report.headcount ? Math.round((report.attendance.todayPresent / report.headcount) * 100) : 0);

  return (
    <div data-testid="admin-dashboard">
      <PageHeader
        title="Overview"
        description="Who is in, what needs a decision, and where payroll stands."
        actions={
          <ButtonLink to="/admin/payroll" icon={Banknote}>
            Open payroll
          </ButtonLink>
        }
      />
      {overview.error && !report ? (
        <Panel className="mb-6">
          <ErrorState error={overview.error} onRetry={overview.refetch} />
        </Panel>
      ) : (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-5 [&>:last-child]:col-span-2 xl:[&>:last-child]:col-span-1">
          <StatCard label="Employees" icon={Users} value={report?.headcount} detail="On record" />
          <StatCard label="Departments" icon={Building2} value={report && Object.keys(report.departments).length} detail="Across the company" />
          <StatCard label="In today" icon={CalendarCheck} value={attendanceRate} suffix="%" detail={report && `${report.attendance.todayPresent} of ${report.headcount} checked in`} />
          <StatCard label="Pending leave" icon={Clock} value={report?.leave.pending} detail="Waiting for a decision" />
          <StatCard label="Latest payroll" icon={Banknote} value={runs.isPending ? undefined : latestRun ? formatEnum(latestRun.status) : 'None yet'} detail={latestRun ? formatMonth(latestRun) : 'Generate the first run'} />
        </div>
      )}

      {expiring.data && expiring.data.length > 0 && (
        <Link to="/documents" className="mt-4 flex items-center gap-3 rounded-card border border-warning/30 bg-warning-soft px-5 py-3.5 font-semibold text-warning-text hover:underline">
          <FileWarning size={18} aria-hidden />
          {plural(expiring.data.length, 'employee document')} expiring in the next 30 days
        </Link>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        {(report || overview.isPending) && (
          <Panel title="Attendance today" description={report && `Out of ${plural(report.headcount, 'employee')}`}>
            {report ? <TodayBreakdown headcount={report.headcount} counts={report.attendance.todayStatus} /> : <Skeleton className="h-48 w-full" />}
          </Panel>
        )}
        <PendingLeavePanel />
      </div>
      <div className="mt-6">
        <NoticePanels />
      </div>
      <RecentActivity />
    </div>
  );
}

function TodayBreakdown({ headcount, counts }: { headcount: number; counts: Partial<Record<(typeof attendanceStatuses)[number], number>> }) {
  const recorded = attendanceStatuses.map((status) => ({ label: formatEnum(status), value: counts[status] ?? 0, color: statusColor[status] }));
  const missing = headcount - recorded.reduce((total, item) => total + item.value, 0);
  // Not checked in is not the same as absent: they may be on leave or still on the way.
  return <BarList max={headcount} items={[...recorded, { label: 'Not checked in', value: Math.max(0, missing), color: 'bg-foreground/25' }]} />;
}

function RecentActivity() {
  const navigate = useNavigate();
  const log = useAuditLog({ page: 1, pageSize: 6 });
  return (
    <Panel
      title="Recent activity"
      flush
      className="mt-6"
      action={
        <ButtonLink to="/admin/audit-log" variant="secondary" size="sm">
          Open audit log
        </ButtonLink>
      }
    >
      {log.error && !log.data ? (
        <ErrorState error={log.error} onRetry={log.refetch} />
      ) : !log.data ? (
        <Skeleton className="m-5 h-40" />
      ) : log.data.items.length === 0 ? (
        <EmptyState title="Nothing recorded yet" className="py-6" />
      ) : (
        <FeedList
          label="Recent activity"
          onSelect={() => navigate('/admin/audit-log')}
          items={log.data.items.map((entry) => {
            const actor = entry.actor?.fullName ?? 'Former employee';
            return {
              id: entry.id,
              title: actor,
              description: `${formatEnum(describeAction(entry.action))} ${describeTarget(entry)}`,
              meta: formatTimestamp(entry.createdAt),
              icon: <Avatar name={actor} />
            };
          })}
        />
      )}
    </Panel>
  );
}
