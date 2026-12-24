import { BriefcaseBusiness, CalendarCheck, Clock, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { BarList, type BarListItem } from '@/components/ui/BarList';
import { Panel } from '@/components/ui/Panel';
import { StatCard } from '@/components/ui/StatCard';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { attendanceStatuses, statusColor } from '@/features/attendance/status';
import { stages } from '@/features/recruitment/stages';
import { formatEnum, plural } from '@/lib/format';
import { useOverview } from './api';
import { ReportsNav } from './ReportsNav';

const byValue = (a: BarListItem, b: BarListItem) => b.value - a.value;

export default function ReportsPage() {
  const overview = useOverview();
  const report = overview.data;
  const isTeam = report?.scope === 'TEAM';

  const header = (
    <>
      <PageHeader title="Reports" description={isTeam ? 'Figures for the people who report to you.' : 'Where the company stands today.'} />
      <ReportsNav />
    </>
  );
  if (overview.error && !report) {
    return (
      <>
        {header}
        <Panel>
          <ErrorState error={overview.error} onRetry={overview.refetch} />
        </Panel>
      </>
    );
  }

  const attendanceRate = report && (report.headcount ? Math.round((report.attendance.todayPresent / report.headcount) * 100) : 0);
  const charts: { title: string; description: string; items?: BarListItem[] }[] = [
    {
      title: 'Headcount by department',
      description: isTeam ? 'Your direct reports' : 'Everyone on record',
      items: report && Object.entries(report.departments).map(([label, value]) => ({ label, value })).sort(byValue)
    },
    {
      title: 'Attendance records',
      description: 'All time, by status',
      items: report && attendanceStatuses.map((status) => ({ label: formatEnum(status), value: report.attendance.status[status] ?? 0, color: statusColor[status] }))
    },
    {
      title: 'Leave requests',
      description: 'All time, by type',
      items: report && Object.entries(report.leave.byType).map(([type, value]) => ({ label: formatEnum(type), value })).sort(byValue)
    },
    {
      title: 'Hiring pipeline',
      description: 'Candidates by stage',
      items: report && stages.map((stage) => ({ label: formatEnum(stage), value: report.recruitment.byStage[stage] ?? 0 }))
    }
  ];

  return (
    <div data-testid="reports-page">
      {header}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Headcount" icon={Users} value={report?.headcount} detail={isTeam ? 'In your team' : 'On record'} />
        <StatCard label="In today" icon={CalendarCheck} value={attendanceRate} suffix="%" detail={report && `${report.attendance.todayPresent} of ${report.headcount} checked in`} />
        <StatCard label="Pending leave" icon={Clock} value={report?.leave.pending} detail="Waiting for a decision" />
        <StatCard label="Open jobs" icon={BriefcaseBusiness} value={report?.recruitment.openJobs} detail={report && plural(report.recruitment.totalCandidates, 'candidate')} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {charts.map(({ title, description, items }) => (
          <Panel key={title} title={title} description={description}>
            {items ? <BarList items={items} /> : <Skeleton className="h-40 w-full" />}
          </Panel>
        ))}
      </div>
    </div>
  );
}
