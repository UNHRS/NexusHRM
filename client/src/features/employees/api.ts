import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Employee } from '@/lib/types';
import type { EmployeeForm } from './schema';

export function useEmployees() {
  return useQuery({ queryKey: ['employees'], queryFn: () => api.get<Employee[]>('/employees') });
}

export function useSaveEmployee(id?: number) {
  return useMutation({
    meta: { inlineError: true, success: id ? 'Changes saved' : 'Employee added' },
    mutationFn: (form: EmployeeForm) => (id ? api.put(`/employees/${id}`, form) : api.post('/employees', form))
  });
}

export function useDeleteEmployee() {
  return useMutation({
    meta: { success: 'Employee deleted' },
    mutationFn: (id: number) => api.delete(`/employees/${id}`)
  });
}

export function useUpdateContact(id: number) {
  return useMutation({
    meta: { inlineError: true, success: 'Contact details saved' },
    mutationFn: (contact: { email: string; phone: string }) => api.put(`/employees/${id}`, contact)
  });
}
