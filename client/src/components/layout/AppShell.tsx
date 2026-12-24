import * as Dialog from '@radix-ui/react-dialog';
import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router';
import { IconButton } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { formatFullDate, today } from '@/lib/dates';
import { useUser } from '@/features/auth/session';
import { navigationFor } from './navigation';
import { Sidebar } from './Sidebar';

function useBreadcrumb() {
  const { role } = useUser();
  const { pathname } = useLocation();
  for (const group of navigationFor(role)) {
    const item = group.items.find(({ to }) => pathname === to || pathname.startsWith(`${to}/`));
    if (item) return [group.label, item.label];
  }
  return ['Nexus HRM'];
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigation = useNavigation();
  const breadcrumb = useBreadcrumb();

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 md:block lg:w-64">
        <Sidebar />
      </aside>

      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-sidebar/50 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in md:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-overlay focus:outline-none data-[state=closed]:animate-nav-out data-[state=open]:animate-nav-in md:hidden"
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="md:pl-56 lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-surface px-4 md:px-6 lg:px-8">
          <IconButton icon={Menu} label="Open navigation" className="-ml-2 md:hidden" onClick={() => setMenuOpen(true)} />
          <ol aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13px]">
            {breadcrumb.map((part, index) => (
              <li key={part} className={cn('truncate', index === breadcrumb.length - 1 ? 'font-semibold' : 'hidden text-muted sm:block')}>
                {index > 0 && <span className="mr-2 hidden text-muted/60 sm:inline">/</span>}
                {part}
              </li>
            ))}
          </ol>
          <time dateTime={today()} className="ml-auto whitespace-nowrap text-[13px] text-muted max-[420px]:hidden">
            {formatFullDate(today())}
          </time>
        </header>

        <main
          id="main"
          tabIndex={-1}
          aria-busy={navigation.state !== 'idle'}
          className="mx-auto max-w-[1400px] px-4 py-6 outline-none md:px-6 lg:px-8 lg:py-8"
        >
          <div key={pathname} className="animate-page-in">
            <Outlet />
          </div>
        </main>
      </div>
      <ScrollRestoration />
    </div>
  );
}
