import {
  Banknote,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CalendarOff,
  ChartColumn,
  ClipboardCheck,
  Clock,
  FileText,
  LayoutDashboard,
  Megaphone,
  Plane,
  ReceiptText,
  ScrollText,
  UserRound,
  Users,
  type LucideIcon
} from 'lucide-react';
import { ADMIN, EVERYONE, LEADERS, MANAGER } from '@/lib/permissions';
import type { Role } from '@/lib/types';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  roles: Role[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** The sidebar, top to bottom. Add or remove an entry here; each role sees what it is listed for. */
const navigation: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard, roles: ADMIN },
      { label: 'Team overview', to: '/manager/dashboard', icon: LayoutDashboard, roles: MANAGER }
    ]
  },
  {
    label: 'My work',
    items: [
      { label: 'My day', to: '/employee/dashboard', icon: Clock, roles: EVERYONE },
      { label: 'My attendance', to: '/employee/attendance', icon: CalendarDays, roles: EVERYONE },
      { label: 'My leave', to: '/employee/leave', icon: Plane, roles: EVERYONE },
      { label: 'Payslips', to: '/employee/payslips', icon: ReceiptText, roles: EVERYONE },
      { label: 'My documents', to: '/documents', icon: FileText, roles: ['MANAGER', 'EMPLOYEE'] },
      { label: 'Profile', to: '/employee/profile', icon: UserRound, roles: EVERYONE }
    ]
  },
  {
    label: 'People',
    items: [
      { label: 'Employees', to: '/admin/employees', icon: Users, roles: ADMIN },
      { label: 'Departments', to: '/admin/departments', icon: Building2, roles: ADMIN },
      { label: 'Documents', to: '/documents', icon: FileText, roles: ADMIN },
      { label: 'Recruitment', to: '/recruitment', icon: BriefcaseBusiness, roles: LEADERS }
    ]
  },
  {
    label: 'Time & leave',
    items: [
      { label: 'Attendance', to: '/admin/attendance', icon: CalendarDays, roles: ADMIN },
      { label: 'Team attendance', to: '/manager/team-attendance', icon: CalendarDays, roles: MANAGER },
      { label: 'Leave approvals', to: '/manager/leave-approvals', icon: ClipboardCheck, roles: LEADERS },
      { label: 'Holidays', to: '/admin/holidays', icon: CalendarOff, roles: ADMIN }
    ]
  },
  {
    label: 'Finance & reports',
    items: [
      { label: 'Payroll', to: '/admin/payroll', icon: Banknote, roles: ADMIN },
      { label: 'Reports', to: '/reports', icon: ChartColumn, roles: LEADERS }
    ]
  },
  {
    label: 'Administration',
    items: [
      { label: 'Announcements', to: '/admin/announcements', icon: Megaphone, roles: ADMIN },
      { label: 'Audit log', to: '/admin/audit-log', icon: ScrollText, roles: ADMIN }
    ]
  }
];

/** An admin runs the company first and looks at their own records last. */
const OWN_RECORDS_LAST: Role[] = ['ADMIN', 'MANAGER'];

export function navigationFor(role: Role): NavGroup[] {
  const groups = navigation
    .map((group) => ({ ...group, items: group.items.filter((item) => item.roles.includes(role)) }))
    .filter((group) => group.items.length > 0);
  if (!OWN_RECORDS_LAST.includes(role)) return groups;
  return [...groups.filter((group) => group.label !== 'My work'), ...groups.filter((group) => group.label === 'My work')];
}
