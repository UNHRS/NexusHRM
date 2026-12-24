import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ButtonLink } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog, Dialog, DialogBody, DialogFooter } from '@/components/ui/Dialog';
import { TextField } from '@/components/ui/Field';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, FormError } from '@/components/ui/States';
import { formatDate } from '@/lib/dates';
import { plural } from '@/lib/format';
import type { Department } from '@/lib/types';
import { useDeleteDepartment, useDepartments, useSaveDepartment } from './api';

const schema = z.object({ name: z.string().trim().min(2, 'Enter a department name') });
const isInUse = ({ _count }: Department) => _count.employees + _count.jobOpenings > 0;

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const departments = useDepartments();
  const remove = useDeleteDepartment();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Department>();
  const [deleting, setDeleting] = useState<Department>();
  const stopDeleting = () => setDeleting(undefined);

  function openForm(department?: Department) {
    setEditing(department);
    setFormOpen(true);
  }

  const columns: Column<Department>[] = [
    { key: 'name', header: 'Department', cell: (row) => <span className="font-semibold">{row.name}</span> },
    { key: 'employees', header: 'Employees', cell: (row) => row._count.employees, numeric: true, align: 'right' },
    { key: 'openings', header: 'Job openings', cell: (row) => row._count.jobOpenings, numeric: true, align: 'right' },
    { key: 'created', header: 'Created', cell: (row) => formatDate(row.createdAt), className: 'whitespace-nowrap' },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (row) => (
        <RowMenu label={`Actions for ${row.name}`}>
          <MenuItem icon={Users} onSelect={() => navigate(`/admin/employees?department=${row.id}`)}>
            View employees
          </MenuItem>
          <MenuItem icon={Pencil} onSelect={() => openForm(row)}>
            Rename
          </MenuItem>
          <MenuItem icon={Trash2} danger onSelect={() => setDeleting(row)}>
            Delete
          </MenuItem>
        </RowMenu>
      )
    }
  ];

  return (
    <>
      <PageHeader
        title="Departments"
        description="Teams that employees, job openings and announcements belong to."
        actions={
          <Button icon={Plus} onClick={() => openForm()}>
            Add department
          </Button>
        }
      />
      <Panel flush>
        <DataTable caption="Departments" testId="department-table" columns={columns} rows={departments.data} query={departments} empty={<EmptyState title="No departments yet" description="Add one before adding employees." />} />
      </Panel>

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Rename ${editing.name}` : 'Add department'}>
        <DepartmentForm key={editing?.id} department={editing} onDone={() => setFormOpen(false)} />
      </Dialog>

      {deleting && isInUse(deleting) ? (
        <Dialog open onClose={stopDeleting} title={`${deleting.name} is still in use`}>
          <DialogBody className="leading-6">
            It has {plural(deleting._count.employees, 'employee')} and {plural(deleting._count.jobOpenings, 'job opening')}. Move them to
            another department first, then delete it.
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={stopDeleting}>
              Close
            </Button>
            {deleting._count.employees > 0 ? (
              <ButtonLink to={`/admin/employees?department=${deleting.id}`}>View employees</ButtonLink>
            ) : (
              <ButtonLink to="/recruitment?view=openings">View job openings</ButtonLink>
            )}
          </DialogFooter>
        </Dialog>
      ) : (
        <ConfirmDialog
          open={Boolean(deleting)}
          title={`Delete ${deleting?.name}?`}
          confirmLabel="Delete department"
          loading={remove.isPending}
          onClose={stopDeleting}
          onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: stopDeleting })}
        >
          Nobody is assigned to it. Announcements addressed to it become company-wide.
        </ConfirmDialog>
      )}
    </>
  );
}

function DepartmentForm({ department, onDone }: { department?: Department; onDone: () => void }) {
  const save = useSaveDepartment(department?.id);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: department?.name ?? '' }
  });
  return (
    <form noValidate onSubmit={handleSubmit((form) => save.mutate(form, { onSuccess: onDone }))}>
      <DialogBody className="space-y-4">
        <TextField label="Name" required error={formState.errors.name?.message} {...register('name')} />
        <FormError message={save.error?.message} />
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {department ? 'Save name' : 'Add department'}
        </Button>
      </DialogFooter>
    </form>
  );
}
