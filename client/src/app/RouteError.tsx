import { EmptyState } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { CircleAlert } from 'lucide-react';

/** Last resort for rendering errors and pages whose code failed to download. */
export function RouteError() {
  return (
    <div role="alert" className="grid min-h-[60dvh] place-items-center">
      <EmptyState
        icon={CircleAlert}
        title="This page ran into a problem"
        description="Reloading usually fixes it. Anything you already saved is safe."
        action={<Button onClick={() => window.location.reload()}>Reload page</Button>}
      />
    </div>
  );
}
