import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { LeaveRequest, LeaveType } from '@/lib/types';

const PENDING_KEY = ['leave', 'pending'];

export function useMyLeave() {
  return useQuery({ queryKey: ['leave', 'me'], queryFn: () => api.get<LeaveRequest[]>('/leave/me') });
}

export function usePendingLeave() {
  return useQuery({ queryKey: PENDING_KEY, queryFn: () => api.get<LeaveRequest[]>('/leave/pending') });
}

export function useAllLeave({ enabled }: { enabled: boolean }) {
  return useQuery({ queryKey: ['leave', 'all'], queryFn: () => api.get<LeaveRequest[]>('/leave/all'), enabled });
}

export function useApplyForLeave() {
  return useMutation({
    meta: { inlineError: true, success: 'Leave request sent' },
    mutationFn: (form: { leaveType: LeaveType; startDate: string; endDate: string; reason: string }) => api.post('/leave', form)
  });
}

interface Decision {
  leave: LeaveRequest;
  decision: 'approve' | 'reject';
  note?: string;
}

/** Takes the request off the queue at once, and puts it back if the server refuses. */
export function useDecideLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ leave, decision, note }: Decision) => api.patch(`/leave/${leave.id}/${decision}`, { note }),
    onMutate: async ({ leave }) => {
      await queryClient.cancelQueries({ queryKey: PENDING_KEY });
      const previous = queryClient.getQueryData<LeaveRequest[]>(PENDING_KEY);
      queryClient.setQueryData<LeaveRequest[]>(PENDING_KEY, (rows) => rows?.filter((row) => row.id !== leave.id));
      return { previous };
    },
    onError: (_error, _decision, context) => {
      queryClient.setQueryData(PENDING_KEY, context?.previous);
      return queryClient.invalidateQueries({ queryKey: PENDING_KEY });
    }
  });
}
