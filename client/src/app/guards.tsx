import { Navigate, Outlet } from 'react-router';
import { Logo } from '@/components/layout/Logo';
import { ErrorState } from '@/components/ui/States';
import { useSession } from '@/features/auth/session';
import { homePath } from '@/lib/permissions';
import type { Role } from '@/lib/types';

export function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
      <Logo className="size-10 animate-pulse" />
    </div>
  );
}

/** Lets the given roles through; others go to their own dashboard, or to sign in. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const session = useSession();
  if (session.isPending) return <FullPageLoader />;
  if (session.error && !session.data) return <ErrorState error={session.error} onRetry={session.refetch} />;
  if (!session.data) return <Navigate to="/login" replace />;
  if (!roles.includes(session.data.role)) return <Navigate to={homePath[session.data.role]} replace />;
  return <Outlet />;
}

/** Sends anyone without a specific destination to the right start page. */
export function HomeRedirect() {
  const session = useSession();
  if (session.isPending) return <FullPageLoader />;
  return <Navigate to={session.data ? homePath[session.data.role] : '/login'} replace />;
}
