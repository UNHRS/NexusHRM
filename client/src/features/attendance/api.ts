import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { monthBounds, type Month } from '@/lib/dates';
import type { Attendance } from '@/lib/types';

/** Whose attendance to read: your own, your direct reports', or everyone's. */
export type AttendanceScope = 'me' | 'team' | 'all';

interface DateRange {
  from: string;
  to: string;
}

export function useAttendance(scope: AttendanceScope, range: DateRange) {
  return useQuery({
    queryKey: ['attendance', scope, range],
    queryFn: () => api.get<Attendance[]>(`/attendance/${scope}`, { ...range })
  });
}

export const useMonthAttendance = (scope: AttendanceScope, month: Month) => useAttendance(scope, monthBounds(month));

export function useCheckIn() {
  return useMutation({
    meta: { success: 'Checked in. Have a good day.' },
    mutationFn: () => api.post<Attendance>('/attendance/check-in')
  });
}

export function useCheckOut() {
  return useMutation({
    meta: { success: 'Checked out. See you tomorrow.' },
    mutationFn: () => api.post<Attendance>('/attendance/check-out')
  });
}
