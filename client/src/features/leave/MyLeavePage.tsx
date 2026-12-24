import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { EnumOptions, SelectField, TextareaField, TextField } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, FormError } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FilterTabs } from '@/components/ui/Tabs';
import { countDays, formatDate } from '@/lib/dates';
import { formatEnum, plural } from '@/lib/format';
import type { LeaveRequest, LeaveStatus } from '@/lib/types';
import { useApplyForLeave, useMyLeave } from './api';
import { LeaveDates, LeaveReason } from './LeaveDates';

const schema = z
  .object({
    leaveType: z.enum(['ANNUAL', 'SICK', 'CASUAL', 'UNPAID']),
    startDate: z.string().min(1, 'Choose a start date'),
    endDate: z.string().min(1, 'Choose an end date'),
    reason: z.string().trim().max(1000, 'Keep the reason under 1,000 characters')
  })
  .refine(({ startDate, endDate }) => !startDate || !endDate || endDate >= startDate, {
    path: ['endDate'],
    message: 'The end date is before the start date'
  });

const columns: Column<LeaveRequest>[] = [
  { key: 'type', header: 'Type', cell: (row) => <span className="font-semibold">{formatEnum(row.leaveType)}</span> },
  { key: 'dates', header: 'Dates', cell: (row) => <LeaveDates leave={row} /> },
  { key: 'reason', header: 'Reason', cell: (row) => <LeaveReason leave={row} /> },
  { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  { key: 'submitted', header: 'Submitted', cell: (row) => formatDate(row.createdAt), className: 'whitespace-nowrap' }
];

export default function MyLeavePage() {
  const leave = useMyLeave();
  const [status, setStatus] = useState<LeaveStatus | 'ALL'>('ALL');
  const count = (value: LeaveStatus) => leave.data?.filter((row) => row.status === value).length;

  return (
    <>
      <PageHeader title="My leave" description="Ask for time off and follow each request." />
      <div className="grid items-start gap-6 xl:grid-cols-[340px_1fr]">
        <Panel title="Request leave">
          <LeaveForm />
        </Panel>
        <Panel flush>
          <div className="border-b p-4">
            <FilterTabs
              label="Status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'ALL', label: 'All', count: leave.data?.length },
                { value: 'PENDING', label: 'Pending', count: count('PENDING') },
                { value: 'APPROVED', label: 'Approved', count: count('APPROVED') },
                { value: 'REJECTED', label: 'Rejected', count: count('REJECTED') }
              ]}
            />
          </div>
          <DataTable
            caption="My leave requests"
            testId="leave-table"
            columns={columns}
            rows={leave.data?.filter((row) => status === 'ALL' || row.status === status)}
            query={leave}
            empty={
              <EmptyState
                title={status === 'ALL' ? 'No leave requests yet' : `No ${status.toLowerCase()} requests`}
                description={status === 'ALL' ? 'Requests you send appear here with their decision.' : undefined}
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}

function LeaveForm() {
  const apply = useApplyForLeave();
  const { register, handleSubmit, reset, control, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { leaveType: 'ANNUAL' as const, startDate: '', endDate: '', reason: '' }
  });
  const errors = formState.errors;
  const [startDate, endDate] = useWatch({ control, name: ['startDate', 'endDate'] });
  const duration = startDate && endDate && endDate >= startDate ? countDays(startDate, endDate) : null;

  return (
    <form
      noValidate
      data-testid="leave-form"
      className="space-y-4"
      onSubmit={handleSubmit((form) => apply.mutate(form, { onSuccess: () => reset() }))}
    >
      <SelectField label="Type" data-testid="leave-type-select" hint="Unpaid leave is deducted from pay" {...register('leaveType')}>
        <EnumOptions values={['ANNUAL', 'SICK', 'CASUAL', 'UNPAID']} />
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <TextField label="First day" type="date" required error={errors.startDate?.message} data-testid="leave-start-input" {...register('startDate')} />
        <TextField
          label="Last day"
          type="date"
          required
          min={startDate || undefined}
          error={errors.endDate?.message}
          hint={duration ? `${plural(duration, 'calendar day')} off` : undefined}
          data-testid="leave-end-input"
          {...register('endDate')}
        />
      </div>
      <TextareaField label="Reason" error={errors.reason?.message} data-testid="leave-reason-input" {...register('reason')} />
      <FormError message={apply.error?.message} />
      <Button type="submit" className="w-full" loading={apply.isPending} data-testid="leave-submit-button">
        Send request
      </Button>
    </form>
  );
}
