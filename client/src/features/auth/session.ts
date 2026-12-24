import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { SESSION_KEY } from '@/lib/query-client';
import type { SessionUser } from '@/lib/types';

/** The signed-in user, or null when there is no session. */
export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: async (): Promise<SessionUser | null> => {
      try {
        return (await api.get<{ user: SessionUser }>('/auth/me')).user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    }
  });
}

/** For screens behind RequireRole, where a session is guaranteed. */
export function useUser(): SessionUser {
  const { data } = useSession();
  if (!data) throw new Error('useUser must be used inside RequireRole');
  return data;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { inlineError: true, refresh: false },
    mutationFn: async (credentials: { username: string; password: string }) =>
      (await api.post<{ user: SessionUser }>('/auth/login', credentials)).user,
    // Whoever was signed in before must not leave data behind.
    onSuccess: (user) => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] });
      queryClient.setQueryData(SESSION_KEY, user);
    }
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { refresh: false },
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => queryClient.setQueryData(SESSION_KEY, null)
  });
}
