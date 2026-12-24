import type { MouseEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ErrorState, Skeleton } from './States';

export interface Column<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  align?: 'right';
  /** Monospaced digits, for money, times and counts. */
  numeric?: boolean;
  className?: string;
}

/** The parts of a query result the table needs to draw its own states. */
interface TableQuery {
  isPending: boolean;
  error: Error | null;
  refetch: () => unknown;
}

interface DataTableProps<Row> {
  caption: string;
  columns: Column<Row>[];
  rows: Row[] | undefined;
  query: TableQuery;
  empty: ReactNode;
  testId?: string;
  /** Opens the row. The first cell becomes a button, so it works from the keyboard too. */
  onRowClick?: (row: Row) => void;
}

const SKELETON_ROWS = 5;

/** Runs the action unless the click was on another control in the row, or in a menu it opened. */
function openRow(event: MouseEvent<HTMLTableRowElement>, action: () => void) {
  const row = event.currentTarget;
  const target = event.target as Element;
  const opener = row.querySelector<HTMLElement>('[data-row-opener]');
  const control = target.closest('a, button');
  if (!row.contains(target) || (control && control !== opener)) return;
  // Gives a drawer somewhere to return focus to when it closes.
  opener?.focus({ preventScroll: true });
  action();
}

export function DataTable<Row extends { id: number }>({ caption, columns, rows, query, empty, testId, onRowClick }: DataTableProps<Row>) {
  if (query.error && !rows) return <ErrorState error={query.error} onRetry={query.refetch} />;
  if (!query.isPending && rows?.length === 0) return <div data-testid={testId}>{empty}</div>;

  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-collapse text-left" data-testid={testId} aria-busy={query.isPending}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b bg-subtle">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  'h-10 whitespace-nowrap px-4 text-[11px] font-bold uppercase tracking-[0.06em] text-muted first:pl-5 last:pr-5',
                  column.align === 'right' && 'text-right'
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows
            ? rows.map((row) => (
                <tr
                  key={row.id}
                  data-testid={testId && `${testId}-row`}
                  onClick={onRowClick && ((event) => openRow(event, () => onRowClick(row)))}
                  className={cn('h-[60px] border-b transition-colors duration-100 last:border-0 hover:bg-subtle', onRowClick && 'cursor-pointer')}
                >
                  {columns.map((column, index) => (
                    <td
                      key={column.key}
                      className={cn(
                        'px-4 py-2.5 first:pl-5 last:pr-5',
                        column.align === 'right' && 'text-right',
                        column.numeric && 'numeric whitespace-nowrap',
                        column.className
                      )}
                    >
                      {onRowClick && index === 0 ? (
                        <button type="button" data-row-opener className="block w-full rounded-badge text-left">
                          {column.cell(row)}
                        </button>
                      ) : (
                        column.cell(row)
                      )}
                    </td>
                  ))}
                </tr>
              ))
            : Array.from({ length: SKELETON_ROWS }, (_, row) => (
                <tr key={row} className="h-[60px] border-b last:border-0">
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 first:pl-5 last:pr-5">
                      <Skeleton className={cn('h-4 w-24', column.align === 'right' && 'ml-auto')} />
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
