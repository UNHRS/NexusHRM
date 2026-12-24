import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { ADMIN, EVERYONE, LEADERS, MANAGER } from '@/lib/permissions';
import type { Role } from '@/lib/types';
import { FullPageLoader, HomeRedirect, RequireRole } from './guards';
import { RouteError } from './RouteError';

/** A page whose code is downloaded when it is first visited. */
function page(path: string, load: () => Promise<{ default: ComponentType }>): RouteObject {
  return { path, lazy: async () => ({ Component: (await load()).default }) };
}

function allow(roles: Role[], children: RouteObject[]): RouteObject {
  return { element: <RequireRole roles={roles} />, children };
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    hydrateFallbackElement: <FullPageLoader />,
    children: [
      page('/login', () => import('@/features/auth/LoginPage')),
      { path: '/admin', element: <Navigate to="/admin/dashboard" replace /> },
      { path: '/manager', element: <Navigate to="/manager/dashboard" replace /> },
      { path: '/employee', element: <Navigate to="/employee/dashboard" replace /> },
      allow(EVERYONE, [
        {
          element: <AppShell />,
          children: [
            {
              errorElement: <RouteError />,
              children: [
                allow(ADMIN, [
                  page('/admin/dashboard', () => import('@/features/dashboard/AdminDashboardPage')),
                  page('/admin/employees', () => import('@/features/employees/EmployeesPage')),
                  page('/admin/departments', () => import('@/features/departments/DepartmentsPage')),
                  page('/admin/attendance', () => import('@/features/attendance/TeamAttendancePage')),
                  page('/admin/payroll', () => import('@/features/payroll/PayrollPage')),
                  page('/admin/holidays', () => import('@/features/holidays/HolidaysPage')),
                  page('/admin/announcements', () => import('@/features/announcements/AnnouncementsPage')),
                  page('/admin/audit-log', () => import('@/features/audit/AuditLogPage'))
                ]),
                allow(MANAGER, [
                  page('/manager/dashboard', () => import('@/features/dashboard/ManagerDashboardPage')),
                  page('/manager/team-attendance', () => import('@/features/attendance/TeamAttendancePage'))
                ]),
                allow(LEADERS, [
                  page('/manager/leave-approvals', () => import('@/features/leave/LeaveApprovalsPage')),
                  page('/recruitment', () => import('@/features/recruitment/RecruitmentPage')),
                  page('/reports', () => import('@/features/reports/ReportsPage')),
                  page('/reports/trends', () => import('@/features/reports/TrendsPage'))
                ]),
                page('/documents', () => import('@/features/documents/DocumentsPage')),
                page('/employee/dashboard', () => import('@/features/dashboard/EmployeeDashboardPage')),
                page('/employee/profile', () => import('@/features/employees/ProfilePage')),
                page('/employee/attendance', () => import('@/features/attendance/MyAttendancePage')),
                page('/employee/leave', () => import('@/features/leave/MyLeavePage')),
                page('/employee/payslips', () => import('@/features/payroll/PayslipsPage'))
              ]
            }
          ]
        }
      ]),
      { path: '*', element: <HomeRedirect /> }
    ]
  }
]);
