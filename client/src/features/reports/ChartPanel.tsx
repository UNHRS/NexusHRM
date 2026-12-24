import type { ReactElement } from 'react';
import { ResponsiveContainer } from 'recharts';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';

/** Series colours, checked for contrast on white and for colour-blind readers. Keep the order. */
export const seriesColors = ['#1458cc', '#d97706', '#0f9488', '#9d4edd'];

export const axisProps = { tickLine: false, axisLine: false, tick: { fontSize: 12, fill: 'hsl(var(--muted))' } };
export const gridProps = { vertical: false, stroke: 'hsl(var(--border))' };
export const tooltipProps = {
  cursor: { fill: 'hsl(var(--foreground) / 0.04)', stroke: 'hsl(var(--border))' },
  isAnimationActive: false,
  contentStyle: { borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 13, padding: '8px 12px' },
  itemStyle: { color: 'hsl(var(--foreground))', padding: 0 },
  labelStyle: { fontWeight: 600, marginBottom: 4 }
};

interface ChartPanelProps {
  title: string;
  description: string;
  query: { isPending: boolean; error: Error | null; refetch: () => unknown };
  isEmpty: boolean;
  empty: string;
  /** The same figures as text, for screen readers and exact values. */
  table: { head: string[]; rows: string[][] };
  children: ReactElement;
}

export function ChartPanel({ title, description, query, isEmpty, empty, table, children }: ChartPanelProps) {
  return (
    <Panel title={title} description={description}>
      {query.isPending ? (
        <Skeleton className="h-[260px] w-full" />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={query.refetch} />
      ) : isEmpty ? (
        <EmptyState title={empty} className="h-[260px] justify-center" />
      ) : (
        <>
          <div aria-hidden>
            <ResponsiveContainer width="100%" height={260}>
              {children}
            </ResponsiveContainer>
          </div>
          <details className="mt-3 border-t pt-3">
            <summary className="w-fit cursor-pointer text-[13px] font-semibold text-muted hover:text-foreground">Show as table</summary>
            <div className="mt-3 relative overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b text-muted">
                    {table.head.map((cell, index) => (
                      <th key={cell} scope="col" className={index > 0 ? 'py-1.5 pl-4 text-right font-semibold' : 'py-1.5 font-semibold'}>
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row[0]} className="border-b last:border-0">
                      {row.map((cell, index) => (
                        <td key={table.head[index]} className={index > 0 ? 'numeric whitespace-nowrap py-1.5 pl-4 text-right' : 'whitespace-nowrap py-1.5'}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Panel>
  );
}
