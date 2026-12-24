import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AttendanceTrendPoint, LeaveTrendPoint, PayrollTrendPoint, ReportOverview } from '@/lib/types';

export function useOverview() {
  return useQuery({ queryKey: ['reports', 'overview'], queryFn: () => api.get<ReportOverview>('/reports/overview') });
}

export type TrendFilters = { months: number; departmentId: string };

function useTrend<Point>(name: string, filters: TrendFilters, enabled = true) {
  return useQuery({
    queryKey: ['reports', name, filters],
    queryFn: () => api.get<Point[]>(`/reports/${name}`, filters),
    placeholderData: keepPreviousData,
    enabled
  });
}

export const usePayrollTrend = (filters: TrendFilters, enabled: boolean) => useTrend<PayrollTrendPoint>('payroll-trend', filters, enabled);
export const useLeaveTrend = (filters: TrendFilters) => useTrend<LeaveTrendPoint>('leave-trend', filters);
export const useAttendanceTrend = (filters: TrendFilters) => useTrend<AttendanceTrendPoint>('attendance-trend', filters);
