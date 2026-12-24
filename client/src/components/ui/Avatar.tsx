import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/format';

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary', className)}
    >
      {initials(name)}
    </span>
  );
}

/** Avatar, name and one supporting line: how people appear in every table. */
export function Person({ name, detail }: { name: string; detail?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={name} />
      <div className="min-w-0">
        <div className="max-w-[240px] truncate font-semibold">{name}</div>
        {detail && <div className="max-w-[240px] truncate text-[13px] text-muted">{detail}</div>}
      </div>
    </div>
  );
}
