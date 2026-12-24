import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { router } from './router';

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        // Over the top bar, where there is nothing to click underneath.
        position="top-right"
        offset={{ top: 4, right: 24 }}
        richColors
        toastOptions={{ style: { fontFamily: 'inherit', borderRadius: '10px' } }}
      />
    </QueryClientProvider>
  );
}
