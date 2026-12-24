import { useNavigate } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { ButtonLink } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { usePendingLeave } from '@/features/leave/api';
import { countDays, formatDateRange } from '@/lib/dates';
import { formatEnum, plural } from '@/lib/format';
import { FeedList } from './FeedList';

const APPROVALS = '/manager/leave-approvals';
const SHOWN = 4;

export function PendingLeavePanel() {
  const navigate = useNavigate();
  const pending = usePendingLeave();
  return (
    <Panel
      title="Leave waiting for you"
      flush
      action={
        <ButtonLink to={APPROVALS} variant="secondary" size="sm">
          Review all
        </ButtonLink>
      }
    >
      {pending.error && !pending.data ? (
        <ErrorState error={pending.error} onRetry={pending.refetch} />
      ) : !pending.data ? (
        <Skeleton className="m-5 h-20" />
      ) : pending.data.length === 0 ? (
        <EmptyState title="All caught up" description="No requests are waiting for a decision." className="py-6" />
      ) : (
        <FeedList
          label="Leave requests"
          onSelect={() => navigate(APPROVALS)}
          items={pending.data.slice(0, SHOWN).map((leave) => ({
            id: leave.id,
            title: leave.employee.fullName,
            description: `${formatEnum(leave.leaveType)}, ${formatDateRange(leave.startDate, leave.endDate)}`,
            meta: plural(countDays(leave.startDate, leave.endDate), 'day'),
            icon: <Avatar name={leave.employee.fullName} />
          }))}
        />
      )}
    </Panel>
  );
}
