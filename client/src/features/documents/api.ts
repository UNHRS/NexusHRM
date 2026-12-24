import { useMutation, useQuery } from '@tanstack/react-query';
import { api, apiUrl } from '@/lib/api';
import type { EmployeeDocument, ExpiringDocument } from '@/lib/types';

export const EXPIRY_WINDOW_DAYS = 30;

export function useDocuments(employeeId: number) {
  return useQuery({ queryKey: ['documents', employeeId], queryFn: () => api.get<EmployeeDocument[]>(`/employees/${employeeId}/documents`) });
}

export function useExpiringDocuments({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['documents', 'expiring'],
    queryFn: () => api.get<ExpiringDocument[]>('/documents/expiring', { days: EXPIRY_WINDOW_DAYS }),
    enabled
  });
}

export function useUploadDocument(employeeId: number) {
  return useMutation({
    meta: { inlineError: true, success: 'Document uploaded' },
    mutationFn: ({ file, docType, expiryDate }: { file: File; docType: string; expiryDate: string }) => {
      const body = new FormData();
      // Fields go before the file so the server has them when the file arrives.
      body.append('docType', docType);
      body.append('expiryDate', expiryDate);
      body.append('file', file);
      return api.post(`/employees/${employeeId}/documents`, body);
    }
  });
}

export function useDeleteDocument() {
  return useMutation({ meta: { success: 'Document deleted' }, mutationFn: (id: number) => api.delete(`/documents/${id}`) });
}

export const downloadUrl = (id: number) => apiUrl(`/documents/${id}/download`);
