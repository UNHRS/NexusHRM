import { LogOut } from 'lucide-react';
import { NavLink } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { useLogout, useUser } from '@/features/auth/session';
import { cn } from '@/lib/cn';
import { formatEnum } from '@/lib/format';
import { Logo } from './Logo';
import { navigationFor } from './navigation';

/** Shared by the fixed desktop rail and the mobile drawer. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const user = useUser();
  const logout = useLogout();

  return (
    <div className="flex h-full flex-col bg-sidebar text-white">
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <Logo className="size-9" />
        <div>
          <div className="text-[15px] font-bold tracking-[-0.01em]">Nexus HRM</div>
          <div className="text-xs text-sidebar-muted">Nexus Operations</div>
        </div>
      </div>

      <nav aria-label="Main" className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 pb-6 pt-2 [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin]">
        {navigationFor(user.role).map((group) => (
          <div key={group.label}>
            <h2 className="mb-1 px-3 text-xs font-medium text-sidebar-muted/80">{group.label}</h2>
            <ul className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'relative flex h-9 items-center gap-3 rounded-control px-3 text-[13.5px] font-medium transition-colors duration-100 focus-visible:outline-white',
                        isActive
                          ? 'bg-primary/35 text-white before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-[#6ea2f5]'
                          : 'text-sidebar-muted hover:bg-white/[0.07] hover:text-white'
                      )
                    }
                  >
                    <Icon size={17} strokeWidth={1.9} aria-hidden />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-white/10 p-4">
        <Avatar name={user.employee.fullName} className="bg-white/10 text-white" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold">{user.employee.fullName}</div>
          <div className="text-xs text-sidebar-muted">{formatEnum(user.role)}</div>
        </div>
        <button
          type="button"
          data-testid="logout-button"
          aria-label="Sign out"
          title="Sign out"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className="grid size-9 shrink-0 place-items-center rounded-control text-sidebar-muted transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white"
        >
          <LogOut size={17} aria-hidden />
        </button>
      </div>
    </div>
  );
}
