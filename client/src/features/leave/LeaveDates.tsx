import { countDays, formatDateRange } from '@/lib/dates';
import { plural } from '@/lib/format';
import type { LeaveRequest } from '@/lib/types';

export function LeaveDates({ leave }: { leave: LeaveRequest }) {
  return (
    <div className="whitespace-nowrap">
      <div className="font-medium">{formatDateRange(leave.startDate, leave.endDate)}</div>
      <div className="text-[13px] text-muted">{plural(countDays(leave.startDate, leave.endDate), 'day')}</div>
    </div>
  );
}

/** The reason given, plus the note left with the decision. */
export function LeaveReason({ leave }: { leave: LeaveRequest }) {
  return (
    <div className="min-w-[180px] max-w-[320px]">
      {leave.reason ? <p className="break-words">{leave.reason}</p> : <p className="text-muted">No reason given</p>}
      {leave.decisionNote && (
        <p className="mt-0.5 break-words text-[13px] text-muted">
          {leave.approver?.fullName ?? 'Approver'}: {leave.decisionNote}
        </p>
      )}
    </div>
  );
}
