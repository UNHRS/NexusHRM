import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { DialogBody, DialogFooter, Drawer } from '@/components/ui/Dialog';
import { EnumOptions, SelectField, TextField } from '@/components/ui/Field';
import { FormError } from '@/components/ui/States';
import { useDepartments } from '@/features/departments/api';
import type { Employee } from '@/lib/types';
import { useEmployees, useSaveEmployee } from './api';
import { employeeSchema, toEmployeeForm } from './schema';

interface EmployeeDrawerProps {
  open: boolean;
  onClose: () => void;
  /** Undefined adds a new employee. */
  employee?: Employee;
}

export function EmployeeDrawer({ open, onClose, employee }: EmployeeDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={employee ? `Edit ${employee.fullName}` : 'Add employee'}
      description={employee ? undefined : 'Create the record now; you can add a login or salary later.'}
    >
      <EmployeeFormFields key={employee?.id} employee={employee} onDone={onClose} />
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 border-b pb-6 last:border-0 last:pb-0 sm:grid-cols-2">
      <legend className="mb-3 text-[15px] font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function EmployeeFormFields({ employee, onDone }: { employee?: Employee; onDone: () => void }) {
  const hasLogin = Boolean(employee?.user);
  const departments = useDepartments();
  const employees = useEmployees();
  const save = useSaveEmployee(employee?.id);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(employeeSchema({ hasLogin })),
    defaultValues: toEmployeeForm(employee)
  });
  const errors = formState.errors;
  const managers = employees.data?.filter((person) => person.id !== employee?.id && person.user && person.user.role !== 'EMPLOYEE');

  return (
    <form
      noValidate
      data-testid="employee-form"
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={handleSubmit((form) => save.mutate(form, { onSuccess: onDone }))}
    >
      <DialogBody className="space-y-6">
        <Section title="Identity">
          <TextField label="Full name" required fieldClassName="sm:col-span-2" error={errors.fullName?.message} data-testid="employee-name-input" {...register('fullName')} />
          <TextField label="Email" type="email" required error={errors.email?.message} data-testid="employee-email-input" {...register('email')} />
          <TextField label="Phone" type="tel" error={errors.phone?.message} {...register('phone')} />
        </Section>

        <Section title="Work details">
          <TextField label="Designation" required error={errors.designation?.message} data-testid="employee-designation-input" {...register('designation')} />
          <TextField label="Joining date" type="date" required error={errors.joiningDate?.message} {...register('joiningDate')} />
          {/* Remounted when options arrive so that the selects show their saved value. */}
          <SelectField key={`departments-${departments.isSuccess}`} label="Department" required error={errors.departmentId?.message} data-testid="employee-department-select" {...register('departmentId')}>
            <option value="">Choose a department</option>
            {departments.data?.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </SelectField>
          <SelectField key={`managers-${employees.isSuccess}`} label="Reports to" error={errors.managerId?.message} {...register('managerId')}>
            <option value="">No manager</option>
            {managers?.map((manager) => (
              <option key={manager.id} value={manager.id}>
                {manager.fullName}
              </option>
            ))}
          </SelectField>
          <TextField label="Basic salary (Rs per month)" type="number" min="0" step="0.01" inputMode="decimal" error={errors.basicSalary?.message} hint="Needed before payroll can run" {...register('basicSalary')} />
          <TextField label="Allowances (Rs per month)" type="number" min="0" step="0.01" inputMode="decimal" error={errors.allowances?.message} {...register('allowances')} />
        </Section>

        <Section title="Account access">
          <TextField label="Username" autoComplete="off" required={hasLogin} error={errors.username?.message} hint={hasLogin ? undefined : 'Leave blank for no login'} data-testid="employee-username-input" {...register('username')} />
          <TextField label={hasLogin ? 'New password' : 'Password'} type="password" autoComplete="new-password" error={errors.password?.message} hint={hasLogin ? 'Leave blank to keep the current one' : 'At least 8 characters'} data-testid="employee-password-input" {...register('password')} />
          <SelectField label="Role" error={errors.role?.message} {...register('role')}>
            <EnumOptions values={['EMPLOYEE', 'MANAGER', 'ADMIN']} />
          </SelectField>
        </Section>
        <FormError message={save.error?.message} />
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending} data-testid="employee-save-button">
          {employee ? 'Save changes' : 'Add employee'}
        </Button>
      </DialogFooter>
    </form>
  );
}
