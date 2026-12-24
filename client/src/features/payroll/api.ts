import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Month } from '@/lib/dates';
import type { OwnPayslip, PayrollRunDetail, PayrollRunSummary } from '@/lib/types';

export function usePayrollRuns() {
  return useQuery({ queryKey: ['payroll', 'runs'], queryFn: () => api.get<PayrollRunSummary[]>('/payroll/runs') });
}

export function usePayrollRun(id: number | undefined) {
  return useQuery({
    queryKey: ['payroll', 'runs', id],
    queryFn: () => api.get<PayrollRunDetail>(`/payroll/runs/${id}`),
    enabled: id !== undefined
  });
}

export function useMyPayslips() {
  return useQuery({ queryKey: ['payroll', 'me'], queryFn: () => api.get<OwnPayslip[]>('/payroll/me') });
}

export function useGeneratePayroll() {
  return useMutation({
    meta: { inlineError: true, success: 'Payroll calculated' },
    mutationFn: (month: Month) => api.post<PayrollRunDetail>('/payroll/generate', month)
  });
}

export function useFinalizePayroll() {
  return useMutation({
    meta: { success: 'Payroll finalized. Payslips are now visible to employees.' },
    mutationFn: (id: number) => api.patch(`/payroll/${id}/finalize`)
  });
}
