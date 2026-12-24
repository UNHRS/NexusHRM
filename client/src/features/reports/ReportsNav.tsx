import { NavLink } from 'react-router';
import { cn } from '@/lib/cn';

const pages = [
  { to: '/reports', label: 'Snapshot' },
  { to: '/reports/trends', label: 'Trends' }
];

export function ReportsNav() {
  return (
    <nav aria-label="Reports" className="mb-6 flex gap-6 border-b">
      {pages.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn('-mb-px border-b-2 pb-2.5 font-semibold transition-colors', isActive ? 'border-primary text-foreground' : 'border-transparent text-muted hover:text-foreground')
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
