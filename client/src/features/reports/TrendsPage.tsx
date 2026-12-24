import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/ui/Tabs';
import { useUser } from '@/features/auth/session';
import { useDepartments } from '@/features/departments/api';
import { currentMonth, formatMonth, formatShortMonth, shiftMonth } from '@/lib/dates';
import { formatEnum, formatMoney } from '@/lib/format';
import type { LeaveTrendPoint, LeaveType } from '@/lib/types';
import { useAttendanceTrend, useLeaveTrend, usePayrollTrend, type TrendFilters } from './api';
import { axisProps, ChartPanel, gridProps, seriesColors, tooltipProps } from './ChartPanel';
import { ReportsNav } from './ReportsNav';

const leaveTypes: LeaveType[] = ['ANNUAL', 'SICK', 'CASUAL', 'UNPAID'];

const compactMoney = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

/** One row per month, including months without leave, with a column for each type. */
function pivotLeave(points: LeaveTrendPoint[] = [], months: number) {
  return Array.from({ length: months }, (_, index) => {
    const month = shiftMonth(currentMonth(), index - months + 1);
    const days = Object.fromEntries(leaveTypes.map((type) => [type, 0])) as Record<LeaveType, number>;
    for (const point of points) {
      if (point.month === month.month && point.year === month.year) days[point.leaveType] = point.totalDays;
    }
    return { ...month, label: formatShortMonth(month), ...days };
  });
}

export default function TrendsPage() {
  const isAdmin = useUser().role === 'ADMIN';
  const [filters, setFilters] = useState<TrendFilters>({ months: 6, departmentId: '' });
  const departments = useDepartments({ enabled: isAdmin });
  const payroll = usePayrollTrend(filters, isAdmin);
  const attendance = useAttendanceTrend(filters);
  const leave = useLeaveTrend(filters);

  const payrollRows = payroll.data?.map((point) => ({ ...point, label: formatShortMonth(point), net: Number(point.totalNetPay) }));
  // Months without a single record would otherwise read as nobody turning up.
  const attendanceRows = attendance.data?.filter((point) => point.records > 0).map((point) => ({ ...point, label: formatShortMonth(point), attended: point.presentPct + point.latePct }));
  const leaveRows = pivotLeave(leave.data, filters.months);

  return (
    <>
      <PageHeader
        title="Reports"
        description="How pay, attendance and leave have changed month by month."
        actions={
          <>
            {isAdmin && (
              <select aria-label="Department" className="control w-52" value={filters.departmentId} onChange={(event) => setFilters({ ...filters, departmentId: event.target.value })}>
                <option value="">All departments</option>
                {departments.data?.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            )}
            <FilterTabs
              label="Period"
              value={String(filters.months)}
              onChange={(months) => setFilters({ ...filters, months: Number(months) })}
              options={['3', '6', '12'].map((value) => ({ value, label: `${value} months` }))}
            />
          </>
        }
      />
      <ReportsNav />
      <div className="grid gap-6 xl:grid-cols-2">
        {isAdmin && (
          <div className="xl:col-span-2">
            <ChartPanel
              title="Net pay"
              description="Total paid out in each finalized payroll"
              query={payroll}
              isEmpty={!payrollRows?.length}
              empty="No finalized payroll in this period"
              table={{
                head: ['Month', 'Employees', 'Gross', 'Deductions', 'Net pay'],
                rows: payrollRows?.map((row) => [formatMonth(row), String(row.employeeCount), formatMoney(row.totalGross), formatMoney(row.totalDeductions), formatMoney(row.net)]) ?? []
              }}
            >
              <BarChart data={payrollRows} margin={{ top: 8, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} width={56} tickFormatter={(value: number) => compactMoney.format(value)} />
                <Tooltip {...tooltipProps} formatter={(value: number) => formatMoney(value)} />
                <Bar dataKey="net" name="Net pay" fill={seriesColors[0]} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
              </BarChart>
            </ChartPanel>
          </div>
        )}
        <ChartPanel
          title="Attendance"
          description="Share of recorded days, and how many of those were late"
          query={attendance}
          isEmpty={!attendanceRows?.length}
          empty="No attendance in this period"
          table={{
            head: ['Month', 'Attended', 'Late', 'Absent'],
            rows: attendanceRows?.map((row) => [formatMonth(row), `${row.attended}%`, `${row.latePct}%`, `${row.absentPct}%`]) ?? []
          }}
        >
          <LineChart data={attendanceRows} margin={{ top: 8, right: 8 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="label" {...axisProps} padding={{ left: 24, right: 24 }} />
            <YAxis {...axisProps} width={44} domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} />
            <Tooltip {...tooltipProps} formatter={(value: number) => `${value}%`} />
            <Legend iconType="circle" iconSize={8} formatter={legendLabel} />
            <Line dataKey="attended" name="Attended" stroke={seriesColors[0]} strokeWidth={2} dot={{ r: 4, fill: seriesColors[0] }} isAnimationActive={false} />
            <Line dataKey="latePct" name="Late" stroke={seriesColors[1]} strokeWidth={2} dot={{ r: 4, fill: seriesColors[1] }} isAnimationActive={false} />
          </LineChart>
        </ChartPanel>
        <ChartPanel
          title="Approved leave"
          description="Calendar days taken, by type"
          query={leave}
          isEmpty={!leave.data?.length}
          empty="No approved leave in this period"
          table={{
            head: ['Month', ...leaveTypes.map(formatEnum)],
            rows: leaveRows.map((row) => [formatMonth(row), ...leaveTypes.map((type) => String(row[type]))])
          }}
        >
          <BarChart data={leaveRows} margin={{ top: 8, right: 8 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis {...axisProps} width={36} allowDecimals={false} />
            <Tooltip {...tooltipProps} />
            <Legend iconType="circle" iconSize={8} formatter={legendLabel} />
            {leaveTypes.map((type, index) => (
              <Bar key={type} dataKey={type} name={formatEnum(type)} stackId="leave" fill={seriesColors[index]} stroke="#fff" strokeWidth={1} maxBarSize={48} isAnimationActive={false} />
            ))}
          </BarChart>
        </ChartPanel>
      </div>
    </>
  );
}

function legendLabel(value: string) {
  return <span className="text-[13px] text-foreground">{value}</span>;
}
