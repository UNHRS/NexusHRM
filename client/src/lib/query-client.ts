import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from './api';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Shown when the mutation succeeds. */
      success?: string;
      /** Set when the form shows the error itself, next to its fields. */
      inlineError?: boolean;
      /** Set to false when the mutation leaves the data on screen as it is. */
      refresh?: boolean;
    };
  }
}

export const SESSION_KEY = ['session'];

function endSessionIfExpired(error: unknown) {
  if (error instanceof ApiError && error.status === 401) queryClient.setQueryData(SESSION_KEY, null);
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError: endSessionIfExpired }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      endSessionIfExpired(error);
      if (!mutation.meta?.inlineError) toast.error(error.message);
    },
    // Any write can affect several screens (dashboards, reports, audit log), so
    // everything on screen is refreshed. Awaited, so dialogs close onto new data.
    onSuccess: async (_data, _variables, _context, mutation) => {
      if (mutation.meta?.refresh !== false) await queryClient.invalidateQueries();
      if (mutation.meta?.success) toast.success(mutation.meta.success);
    }
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500)
    }
  }
});
