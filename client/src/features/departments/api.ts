import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Department } from '@/lib/types';

export function useDepartments({ enabled = true } = {}) {
  return useQuery({ queryKey: ['departments'], queryFn: () => api.get<Department[]>('/departments'), enabled });
}

export function useSaveDepartment(id?: number) {
  return useMutation({
    meta: { inlineError: true, success: id ? 'Department renamed' : 'Department added' },
    mutationFn: (form: { name: string }) => (id ? api.put(`/departments/${id}`, form) : api.post('/departments', form))
  });
}

export function useDeleteDepartment() {
  return useMutation({
    meta: { success: 'Department deleted' },
    mutationFn: (id: number) => api.delete(`/departments/${id}`)
  });
}
