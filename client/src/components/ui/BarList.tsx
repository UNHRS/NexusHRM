import { cn } from '@/lib/cn';
import { EmptyState } from './States';

export interface BarListItem {
  label: string;
  value: number;
  /** Tailwind background class; only for values that carry a status. */
  color?: string;
}

/** Horizontal bars with the value written next to each, scaled to `max` or the largest value. */
export function BarList({ items, max, empty = 'Nothing to show yet' }: { items: BarListItem[]; max?: number; empty?: string }) {
  if (items.length === 0) return <EmptyState title={empty} className="py-6" />;
  const scale = max || Math.max(...items.map((item) => item.value), 1);
  return (
    <dl className="space-y-4">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-4 text-[13px]">
            <dt className="font-medium">{item.label}</dt>
            <dd className="numeric font-semibold">{item.value}</dd>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-foreground/[0.06]" aria-hidden>
            <div
              className={cn('h-full rounded-full', item.color ?? 'bg-primary')}
              style={{ width: `${Math.min(100, (item.value / scale) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </dl>
  );
}
