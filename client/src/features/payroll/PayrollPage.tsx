import { Calculator, Lock, RefreshCw } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import Stepper, { Step } from '@/components/react-bits/Stepper';
import { Person } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog, DialogBody, Drawer } from '@/components/ui/Dialog';
import { MonthPicker } from '@/components/ui/MonthPicker';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, FormError, Skeleton } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { currentMonth, formatMonth, formatTimestamp } from '@/lib/dates';
import { formatMoney, formatWholeMoney, plural, sumBy } from '@/lib/format';
import type { PayrollRunDetail, PayrollRunSummary } from '@/lib/types';
import { useFinalizePayroll, useGeneratePayroll, usePayrollRun, usePayrollRuns } from './api';
import { PayslipBreakdown } from './PayslipBreakdown';

type Slip = PayrollRunDetail['payslips'][number];

const slipColumns: Column<Slip>[] = [
  { key: 'employee', header: 'Employee', cell: (row) => <Person name={row.employee.fullName} detail={row.employee.department.name} /> },
  { key: 'present', header: 'Present', cell: (row) => `${Number(row.presentDays)} / ${row.workingDays}`, numeric: true, align: 'right' },
  { key: 'unpaid', header: 'Unpaid days', cell: (row) => Number(row.unpaidLeaveDays), numeric: true, align: 'right' },
  { key: 'late', header: 'Late deduction', cell: (row) => formatMoney(row.lateDeduction), numeric: true, align: 'right' },
  { key: 'gross', header: 'Gross', cell: (row) => formatMoney(row.grossPay), numeric: true, align: 'right' },
  { key: 'deductions', header: 'Deductions', cell: (row) => formatMoney(row.totalDeductions), numeric: true, align: 'right' },
  { key: 'net', header: 'Net pay', cell: (row) => <span className="font-semibold">{formatMoney(row.netPay)}</span>, numeric: true, align: 'right' }
];

const runColumns: Column<PayrollRunSummary>[] = [
  { key: 'period', header: 'Month', cell: (row) => <span className="font-semibold">{formatMonth(row)}</span> },
  { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  { key: 'employees', header: 'Employees', cell: (row) => row._count.payslips, numeric: true, align: 'right' },
  { key: 'payout', header: 'Net payout', cell: (row) => formatMoney(row.totalPayout), numeric: true, align: 'right' }
];

/** The component's own greys are too faint for small text. */
const stepperColors = { '--stepper-ink': 'hsl(var(--foreground))', '--stepper-muted': 'hsl(var(--muted))' } as CSSProperties;

export default function PayrollPage() {
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<Slip>();
  const [confirming, setConfirming] = useState(false);
  const runs = usePayrollRuns();
  const summary = runs.data?.find((run) => run.month === month.month && run.year === month.year);
  const run = usePayrollRun(summary?.id);
  const generate = useGeneratePayroll();
  const finalize = useFinalizePayroll();
  const label = formatMonth(month);

  function changeMonth(next: { month: number; year: number }) {
    generate.reset();
    setMonth({ month: next.month, year: next.year });
  }

  // Past the last step means every step is complete.
  const step = !summary ? 1 : summary.status === 'DRAFT' ? 2 : 4;

  const generateButton = (
    <Button
      icon={summary ? RefreshCw : Calculator}
      variant={summary ? 'secondary' : 'primary'}
      loading={generate.isPending}
      onClick={() => generate.mutate(month)}
      data-testid="payroll-generate"
    >
      {summary ? 'Recalculate' : 'Generate payroll'}
    </Button>
  );

  return (
    <>
      <PageHeader title="Payroll" description="Calculate a month from attendance and approved leave, check it, then lock it." actions={<MonthPicker value={month} onChange={changeMonth} />} />

      <Panel className="mb-6">
        {runs.isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <Stepper
            key={label}
            step={step}
            theme="light"
            accentColor="#1458cc"
            frame={false}
            style={stepperColors}
            radius={16}
            width="100%"
            transition="fade"
            showFooter={false}
            disableStepIndicators
            completedContent={
              <Stage title={`${label} is finalized`} description="Payslips are locked and visible to employees. Nothing here can change." />
            }
          >
            <Step title="Generate">
              <Stage title={`${label} has not been calculated`} description="This creates a draft payslip for everyone employed in the month. You can recalculate it as often as you need." action={generateButton} />
            </Step>
            <Step title="Review">
              <Stage
                title={`${label} is a draft`}
                description={
                  run.data
                    ? `Calculated ${formatTimestamp(run.data.generatedAt)}. Recalculate if attendance, leave or salaries have changed since. Employees cannot see it yet.`
                    : 'Employees cannot see it yet.'
                }
                action={
                  <>
                    {generateButton}
                    <Button icon={Lock} onClick={() => setConfirming(true)} disabled={generate.isPending || !run.data} data-testid="payroll-finalize">
                      Finalize payroll
                    </Button>
                  </>
                }
              />
            </Step>
            <Step title="Finalize">{null}</Step>
          </Stepper>
        )}
        {generate.error && (
          <div className="mt-4">
            <FormError message={generate.error.message} />
          </div>
        )}
      </Panel>

      {summary && (
        <Panel flush className="mb-6">
          <Totals run={run.data} />
          <DataTable caption={`Payslips for ${label}`} testId="payroll-table" columns={slipColumns} rows={run.data?.payslips} query={run} onRowClick={setSelected} empty={<EmptyState title="No payslips in this run" />} />
        </Panel>
      )}

      <Panel flush title="History" description="Choose a month to open it.">
        <DataTable caption="Payroll runs" testId="payroll-runs-table" columns={runColumns} rows={runs.data} query={runs} onRowClick={changeMonth} empty={<EmptyState title="No payroll has been run yet" />} />
      </Panel>

      <Drawer open={Boolean(selected)} onClose={() => setSelected(undefined)} title={selected?.employee.fullName ?? ''} description={selected && `${selected.employee.designation}, ${label}`}>
        <DialogBody>{selected && <PayslipBreakdown payslip={selected} />}</DialogBody>
      </Drawer>

      <ConfirmDialog
        open={confirming}
        tone="primary"
        title={`Finalize ${label}?`}
        confirmLabel="Finalize payroll"
        loading={finalize.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => summary && finalize.mutate(summary.id, { onSettled: () => setConfirming(false) })}
      >
        {run.data && (
          <>
            {plural(run.data.payslips.length, 'employee')} will be paid{' '}
            <strong className="numeric">{formatMoney(sumBy(run.data.payslips, (slip) => slip.netPay))}</strong> in total.{' '}
          </>
        )}
        Employees will see their payslips, and this month can never be recalculated.
      </ConfirmDialog>
    </>
  );
}

function Stage({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="max-w-xl">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-0.5 text-pretty leading-6 text-muted">{description}</p>
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

function Totals({ run }: { run: PayrollRunDetail | undefined }) {
  const totals = [
    ['Employees', run && String(run.payslips.length)],
    ['Gross', run && formatWholeMoney(sumBy(run.payslips, (slip) => slip.grossPay))],
    ['Deductions', run && formatWholeMoney(sumBy(run.payslips, (slip) => slip.totalDeductions))],
    ['Net payout', run && formatWholeMoney(sumBy(run.payslips, (slip) => slip.netPay))]
  ];
  return (
    <dl className="grid grid-cols-2 border-b lg:grid-cols-4">
      {totals.map(([label, value]) => (
        <div key={label} className="border-border p-4 md:px-5 lg:border-r lg:last:border-r-0">
          <dt className="text-[13px] text-muted">{label}</dt>
          <dd className="numeric mt-1 text-lg font-semibold">{value ?? <Skeleton className="h-6 w-24" />}</dd>
        </div>
      ))}
    </dl>
  );
}
