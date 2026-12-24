import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  /** Removes the body padding, for tables and lists that run edge to edge. */
  flush?: boolean;
}

export function Panel({ title, description, action, flush, className, children, ...props }: PanelProps) {
  return (
    <section className={cn('min-w-0 rounded-card border bg-surface', className)} {...props}>
      {title && (
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 pt-4 md:px-5 md:pt-5">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn(flush ? title && 'mt-4 border-t' : 'p-4 md:p-5')}>{children}</div>
    </section>
  );
}
