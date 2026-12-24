import type { LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import CountUp from '@/components/react-bits/CountUp';
import SpotlightCard from '@/components/react-bits/SpotlightCard';
import { Skeleton } from './States';

const surface = {
  '--spotlight-card-border': 'hsl(var(--border))',
  '--spotlight-card-shadow': 'none'
} as CSSProperties;

interface StatCardProps {
  label: string;
  /** Numbers count up; anything else is shown as it is. Undefined while loading. */
  value: number | string | undefined;
  suffix?: string;
  detail?: ReactNode;
  icon?: LucideIcon;
}

export function StatCard({ label, value, suffix, detail, icon: Icon }: StatCardProps) {
  return (
    <SpotlightCard
      theme="light"
      spotlightColor="#1458cc"
      proximity={0}
      flare={false}
      className="!rounded-card !p-4 md:!p-5"
      style={surface}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[13px] font-medium text-muted">{label}</h3>
        {Icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-control bg-primary-soft text-primary">
            <Icon size={16} aria-hidden />
          </span>
        )}
      </div>
      <div className="mt-1 min-h-9 text-[26px] font-bold leading-9 tracking-[-0.02em]">
        {value === undefined ? (
          <Skeleton className="mt-1 h-7 w-20" />
        ) : typeof value === 'number' ? (
          <CountUp to={value} suffix={suffix} duration={0.8} trigger="load" />
        ) : (
          value
        )}
      </div>
      {detail && <div className="mt-0.5 text-[13px] text-muted">{detail}</div>}
    </SpotlightCard>
  );
}
