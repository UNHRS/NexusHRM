import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AuditPage } from '@/lib/types';

export type AuditFilters = { page: number; pageSize: number; targetType?: string; actorId?: string; from?: string; to?: string };

export function useAuditLog(filters: AuditFilters) {
  return useQuery({
    queryKey: ['audit', filters],
    queryFn: () => api.get<AuditPage>('/audit-logs', filters),
    placeholderData: keepPreviousData
  });
}
