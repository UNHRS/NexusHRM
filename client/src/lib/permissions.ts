import type { Role } from './types';

export const ADMIN: Role[] = ['ADMIN'];
export const MANAGER: Role[] = ['MANAGER'];
export const LEADERS: Role[] = ['ADMIN', 'MANAGER'];
export const EVERYONE: Role[] = ['ADMIN', 'MANAGER', 'EMPLOYEE'];

export const homePath: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  MANAGER: '/manager/dashboard',
  EMPLOYEE: '/employee/dashboard'
};
