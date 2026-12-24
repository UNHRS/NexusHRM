import { Ban, Check, CircleDashed, Clock, Lock, Pause, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatEnum } from '@/lib/format';
import type { AttendanceStatus, JobStatus, LeaveStatus, PayrollStatus } from '@/lib/types';

type Status = AttendanceStatus | LeaveStatus | PayrollStatus | JobStatus;

const tones = {
  success: 'bg-success-soft text-success-text',
  warning: 'bg-warning-soft text-warning-text',
  destructive: 'bg-destructive-soft text-destructive-text',
  primary: 'bg-primary-soft text-primary',
  neutral: 'bg-foreground/[0.06] text-foreground/80'
};

const statuses: Record<Status, [keyof typeof tones, LucideIcon]> = {
  PRESENT: ['success', Check],
  LATE: ['warning', Clock],
  HALF_DAY: ['neutral', CircleDashed],
  ABSENT: ['destructive', X],
  PENDING: ['warning', Clock],
  APPROVED: ['success', Check],
  REJECTED: ['destructive', X],
  DRAFT: ['warning', CircleDashed],
  FINALIZED: ['success', Lock],
  OPEN: ['success', Check],
  ON_HOLD: ['neutral', Pause],
  CLOSED: ['neutral', Ban]
};

interface BadgeProps {
  tone?: keyof typeof tones;
  icon?: LucideIcon;
  children: string;
}

export function Badge({ tone = 'neutral', icon: Icon, children }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-badge px-2 py-1 text-xs font-semibold', tones[tone])}>
      {Icon && <Icon size={12} strokeWidth={2.75} aria-hidden />}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const [tone, icon] = statuses[status];
  return (
    <Badge tone={tone} icon={icon}>
      {formatEnum(status)}
    </Badge>
  );
}
