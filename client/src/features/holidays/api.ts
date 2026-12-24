import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Holiday } from '@/lib/types';

/** A calendar year of holidays, or every one from a date on. */
export function useHolidays(filter: { year: number } | { from: string }) {
  return useQuery({ queryKey: ['holidays', filter], queryFn: () => api.get<Holiday[]>('/holidays', filter) });
}

export function useSaveHoliday(id?: number) {
  return useMutation({
    meta: { inlineError: true, success: id ? 'Holiday updated' : 'Holiday added' },
    mutationFn: (form: { name: string; date: string }) => (id ? api.put(`/holidays/${id}`, form) : api.post('/holidays', form))
  });
}

export function useDeleteHoliday() {
  return useMutation({ meta: { success: 'Holiday deleted' }, mutationFn: (id: number) => api.delete(`/holidays/${id}`) });
}
