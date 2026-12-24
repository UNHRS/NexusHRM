import { ChevronDown, ReceiptText } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { formatMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { useMyPayslips } from './api';
import { PayslipBreakdown } from './PayslipBreakdown';

export default function PayslipsPage() {
  const payslips = useMyPayslips();
  return (
    <>
      <PageHeader title="Payslips" description="One for each month, available once payroll is finalized." />
      <Panel flush className="max-w-4xl">
        {payslips.error && !payslips.data ? (
          <ErrorState error={payslips.error} onRetry={payslips.refetch} />
        ) : payslips.isPending ? (
          <div className="space-y-5 p-5" aria-busy>
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : payslips.data?.length === 0 ? (
          <EmptyState icon={ReceiptText} title="No payslips yet" description="Your first one appears when HR finalizes a payroll that includes you." />
        ) : (
          payslips.data?.map((payslip, index) => (
            <details key={payslip.id} open={index === 0} className="group border-b last:border-0">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 px-5 py-3 transition-colors hover:bg-subtle [&::-webkit-details-marker]:hidden">
                <span className="flex-1 font-semibold">{formatMonth(payslip.payrollRun)}</span>
                <span className="numeric font-semibold">{formatMoney(payslip.netPay)}</span>
                <ChevronDown size={18} aria-hidden className="text-muted transition-transform duration-150 group-open:rotate-180" />
              </summary>
              <div className="border-t bg-subtle p-5">
                <PayslipBreakdown payslip={payslip} />
              </div>
            </details>
          ))
        )}
      </Panel>
    </>
  );
}
