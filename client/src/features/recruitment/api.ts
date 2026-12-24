import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Candidate, CandidateStage, JobOpening } from '@/lib/types';

export function useJobs() {
  return useQuery({ queryKey: ['recruitment', 'jobs'], queryFn: () => api.get<JobOpening[]>('/recruitment/jobs') });
}

export function useCandidates() {
  return useQuery({ queryKey: ['recruitment', 'candidates'], queryFn: () => api.get<Candidate[]>('/recruitment/candidates') });
}

export function useSaveJob(id?: number) {
  return useMutation({
    meta: { inlineError: true, success: id ? 'Opening updated' : 'Opening added' },
    mutationFn: (form: object) => (id ? api.put(`/recruitment/jobs/${id}`, form) : api.post('/recruitment/jobs', form))
  });
}

export function useDeleteJob() {
  return useMutation({ meta: { success: 'Opening deleted' }, mutationFn: (id: number) => api.delete(`/recruitment/jobs/${id}`) });
}

export function useSaveCandidate(id?: number) {
  return useMutation({
    meta: { inlineError: true, success: id ? 'Candidate updated' : 'Candidate added' },
    mutationFn: (form: object) => (id ? api.put(`/recruitment/candidates/${id}`, form) : api.post('/recruitment/candidates', form))
  });
}

export function useMoveCandidate() {
  return useMutation({
    meta: { success: 'Candidate moved' },
    mutationFn: ({ id, stage }: { id: number; stage: CandidateStage }) => api.put(`/recruitment/candidates/${id}`, { stage })
  });
}

export function useDeleteCandidate() {
  return useMutation({ meta: { success: 'Candidate deleted' }, mutationFn: (id: number) => api.delete(`/recruitment/candidates/${id}`) });
}
