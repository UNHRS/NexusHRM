import { cn } from '@/lib/cn';

interface FilterTabsProps<Value extends string> {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: { value: Value; label: string; count?: number }[];
}

/** Switches which records a list shows. For navigation between pages, use links. */
export function FilterTabs<Value extends string>({ label, value, onChange, options }: FilterTabsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto [scrollbar-width:none] rounded-control bg-foreground/[0.05] p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-badge px-3 text-[13px] font-semibold transition-colors duration-150',
              active ? 'bg-surface text-foreground shadow-sm' : 'text-muted hover:text-foreground'
            )}
          >
            {option.label}
            {option.count !== undefined && <span className="numeric text-muted">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
