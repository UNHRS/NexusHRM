import { Check, PartyPopper, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Person } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Dialog, DialogBody, DialogFooter } from '@/components/ui/Dialog';
import { TextareaField } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { EmptyState } from '@/components/ui/States';
import { Badge, StatusBadge } from '@/components/ui/StatusBadge';
import { FilterTabs } from '@/components/ui/Tabs';
import { useUser } from '@/features/auth/session';
import { formatDate, formatDateRange } from '@/lib/dates';
import { formatEnum } from '@/lib/format';
import type { LeaveRequest } from '@/lib/types';
import { useAllLeave, useDecideLeave, usePendingLeave } from './api';
import { LeaveDates, LeaveReason } from './LeaveDates';

const requestColumns: Column<LeaveRequest>[] = [
  { key: 'employee', header: 'Employee', cell: (row) => <Person name={row.employee.fullName} detail={row.employee.department.name} /> },
  { key: 'type', header: 'Type', cell: (row) => <Badge>{formatEnum(row.leaveType)}</Badge> },
  { key: 'dates', header: 'Dates', cell: (row) => <LeaveDates leave={row} /> },
  { key: 'reason', header: 'Reason', cell: (row) => <LeaveReason leave={row} /> },
  { key: 'submitted', header: 'Submitted', cell: (row) => formatDate(row.createdAt), className: 'whitespace-nowrap' }
];

const historyColumns: Column<LeaveRequest>[] = [
  ...requestColumns,
  { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  { key: 'approver', header: 'Decided by', cell: (row) => row.approver?.fullName ?? '–', className: 'whitespace-nowrap' }
];

export default function LeaveApprovalsPage() {
  const isAdmin = useUser().role === 'ADMIN';
  const [view, setView] = useState<'pending' | 'history'>('pending');
  const [rejecting, setRejecting] = useState<LeaveRequest>();
  const pending = usePendingLeave();
  const all = useAllLeave({ enabled: isAdmin && view === 'history' });
  const decide = useDecideLeave();

  function approve(leave: LeaveRequest) {
    decide.mutate({ leave, decision: 'approve' }, { onSuccess: () => toast.success(`Approved ${leave.employee.fullName}'s leave`) });
  }

  function reject(leave: LeaveRequest, note: string) {
    setRejecting(undefined);
    decide.mutate({ leave, decision: 'reject', note }, { onSuccess: () => toast.success(`Rejected ${leave.employee.fullName}'s leave`) });
  }

  const pendingColumns: Column<LeaveRequest>[] = [
    ...requestColumns,
    {
      key: 'actions',
      header: <span className="sr-only">Decision</span>,
      align: 'right',
      cell: (row) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" icon={Check} onClick={() => approve(row)} data-testid={`approve-leave-${row.id}`}>
            Approve
          </Button>
          <Button size="sm" variant="secondary" icon={X} onClick={() => setRejecting(row)} data-testid={`reject-leave-${row.id}`}>
            Reject
          </Button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader
        title="Leave approvals"
        description={isAdmin ? 'Requests from across the company.' : 'Requests from the people who report to you.'}
        actions={
          isAdmin && (
            <FilterTabs
              label="Requests"
              value={view}
              onChange={setView}
              options={[
                { value: 'pending', label: 'Pending', count: pending.data?.length },
                { value: 'history', label: 'All requests' }
              ]}
            />
          )
        }
      />
      <Panel flush>
        {view === 'pending' ? (
          <DataTable
            caption="Pending leave requests"
            testId="leave-approvals-table"
            columns={pendingColumns}
            rows={pending.data}
            query={pending}
            empty={<EmptyState icon={PartyPopper} title="Nothing waiting on you" description="New requests appear here as soon as they are sent." />}
          />
        ) : (
          <DataTable caption="All leave requests" testId="leave-history-table" columns={historyColumns} rows={all.data} query={all} empty={<EmptyState title="No leave requests yet" />} />
        )}
      </Panel>

      <Dialog
        open={Boolean(rejecting)}
        onClose={() => setRejecting(undefined)}
        title={`Reject ${rejecting?.employee.fullName}'s leave?`}
        description={rejecting && `${formatEnum(rejecting.leaveType)} leave, ${formatDateRange(rejecting.startDate, rejecting.endDate)}`}
      >
        <RejectForm onCancel={() => setRejecting(undefined)} onReject={(note) => rejecting && reject(rejecting, note)} />
      </Dialog>
    </>
  );
}

function RejectForm({ onCancel, onReject }: { onCancel: () => void; onReject: (note: string) => void }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (note.trim()) onReject(note.trim());
    else setError('Say why, so they know what to change');
  }

  return (
    <form noValidate onSubmit={submit}>
      <DialogBody>
        <TextareaField
          label="Reason"
          required
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          error={error}
          hint="They will see this with the decision"
          data-testid="reject-reason-input"
        />
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" data-testid="reject-confirm-button">
          Reject leave
        </Button>
      </DialogFooter>
    </form>
  );
}
