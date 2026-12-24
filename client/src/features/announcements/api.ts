import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Announcement } from '@/lib/types';

export function useAnnouncements() {
  return useQuery({ queryKey: ['announcements'], queryFn: () => api.get<Announcement[]>('/announcements') });
}

export function usePostAnnouncement() {
  return useMutation({
    meta: { inlineError: true, success: 'Announcement posted' },
    mutationFn: (form: { title: string; body: string; departmentId: string; expiresAt: string }) => api.post('/announcements', form)
  });
}

export function useDeleteAnnouncement() {
  return useMutation({ meta: { success: 'Announcement deleted' }, mutationFn: (id: number) => api.delete(`/announcements/${id}`) });
}
