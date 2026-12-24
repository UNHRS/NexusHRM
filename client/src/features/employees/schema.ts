import { z } from 'zod';
import { toDateInput, today } from '@/lib/dates';
import type { Employee } from '@/lib/types';

const amount = (label: string) =>
  z.string().refine((value) => value === '' || Number(value) >= 0, `${label} must be a positive amount`);

const fields = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name'),
  email: z.string().trim().pipe(z.email('Enter a valid email address')),
  phone: z.string().trim(),
  designation: z.string().trim().min(2, 'Enter a designation'),
  joiningDate: z.string().min(1, 'Choose a joining date'),
  departmentId: z.string().min(1, 'Choose a department'),
  managerId: z.string(),
  basicSalary: amount('Basic salary'),
  allowances: amount('Allowances'),
  role: z.enum(['EMPLOYEE', 'MANAGER', 'ADMIN']),
  username: z.string().trim(),
  password: z.string()
});

export type EmployeeForm = z.infer<typeof fields>;

/** An existing login may keep its password; a new one needs both parts. */
export function employeeSchema({ hasLogin }: { hasLogin: boolean }) {
  return fields.superRefine((form, context) => {
    const fail = (path: keyof EmployeeForm, message: string) => context.addIssue({ code: 'custom', path: [path], message });
    if ((hasLogin || form.password) && form.username.length < 3) fail('username', 'Enter a username of at least 3 characters');
    if (!hasLogin && form.username && !form.password) fail('password', 'Set a password for the new login');
    if (form.password && form.password.length < 8) fail('password', 'Use at least 8 characters');
    if (Number(form.allowances) > 0 && !form.basicSalary) fail('basicSalary', 'Enter a basic salary first');
  });
}

export function toEmployeeForm(employee?: Employee): EmployeeForm {
  return {
    fullName: employee?.fullName ?? '',
    email: employee?.email ?? '',
    phone: employee?.phone ?? '',
    designation: employee?.designation ?? '',
    joiningDate: employee ? toDateInput(employee.joiningDate) : today(),
    departmentId: String(employee?.departmentId ?? ''),
    managerId: String(employee?.managerId ?? ''),
    basicSalary: String(employee?.salaryStructure?.basicSalary ?? ''),
    allowances: String(employee?.salaryStructure?.allowances ?? ''),
    role: employee?.user?.role ?? 'EMPLOYEE',
    username: employee?.user?.username ?? '',
    password: ''
  };
}
