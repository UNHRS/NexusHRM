import { ChevronLeft, ChevronRight } from 'lucide-react';
import { currentMonth, formatMonth, shiftMonth, type Month } from '@/lib/dates';
import { IconButton } from './Button';

/** Steps through months; the future is not available. */
export function MonthPicker({ value, onChange }: { value: Month; onChange: (month: Month) => void }) {
  const now = currentMonth();
  const isCurrent = value.year === now.year && value.month === now.month;
  return (
    <div className="flex h-10 items-center rounded-control border border-input bg-surface" role="group" aria-label="Month">
      <IconButton icon={ChevronLeft} label="Previous month" onClick={() => onChange(shiftMonth(value, -1))} />
      <span className="min-w-[128px] text-center font-semibold tabular-nums" aria-live="polite">
        {formatMonth(value)}
      </span>
      <IconButton icon={ChevronRight} label="Next month" disabled={isCurrent} onClick={() => onChange(shiftMonth(value, 1))} />
    </div>
  );
}
