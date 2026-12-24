import { FileText, Pencil, Search, Trash2, UserPlus } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { Person } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { EnumOptions } from '@/components/ui/Field';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { Pagination } from '@/components/ui/Pagination';
import { Panel } from '@/components/ui/Panel';
import { EmptyState } from '@/components/ui/States';
import { Badge } from '@/components/ui/StatusBadge';
import { useUser } from '@/features/auth/session';
import { useDepartments } from '@/features/departments/api';
import { formatDate } from '@/lib/dates';
import { formatEnum, plural } from '@/lib/format';
import type { Employee } from '@/lib/types';
import { useDeleteEmployee, useEmployees } from './api';
import { EmployeeDrawer } from './EmployeeDrawer';

const PAGE_SIZE = 20;

function matches(employee: Employee, filters: { search: string; department: string; role: string }) {
  const query = filters.search.trim().toLowerCase();
  const role = employee.user?.role ?? 'NONE';
  return (
    (!filters.department || String(employee.departmentId) === filters.department) &&
    (!filters.role || role === filters.role) &&
    (!query || [employee.fullName, employee.email, employee.designation].some((value) => value.toLowerCase().includes(query)))
  );
}

export default function EmployeesPage() {
  const user = useUser();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<Employee>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleting, setDeleting] = useState<Employee>();
  const employees = useEmployees();
  const departments = useDepartments();
  const remove = useDeleteEmployee();

  // Filters live in the URL, so a filtered list can be linked to and survives a reload.
  const filters = { search: params.get('search') ?? '', department: params.get('department') ?? '', role: params.get('role') ?? '' };
  const search = useDeferredValue(filters.search);
  const visible = employees.data?.filter((employee) => matches(employee, { ...filters, search }));
  const lastPage = Math.max(1, Math.ceil((visible?.length ?? 0) / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(params.get('page')) || 1), lastPage);
  const isFiltered = Boolean(filters.search || filters.department || filters.role);

  function setParam(name: string, value: string) {
    setParams(
      (current) => {
        if (name !== 'page') current.delete('page');
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true, preventScrollReset: true }
    );
  }

  function openDrawer(employee?: Employee) {
    setEditing(employee);
    setDrawerOpen(true);
  }

  const columns: Column<Employee>[] = [
    { key: 'employee', header: 'Employee', cell: (row) => <Person name={row.fullName} detail={row.email} /> },
    { key: 'designation', header: 'Designation', cell: (row) => row.designation, className: 'min-w-[150px]' },
    { key: 'department', header: 'Department', cell: (row) => row.department.name, className: 'min-w-[150px]' },
    { key: 'manager', header: 'Reports to', cell: (row) => row.manager?.fullName ?? <span className="text-muted">Nobody</span>, className: 'whitespace-nowrap' },
    { key: 'phone', header: 'Phone', cell: (row) => row.phone ?? '–', numeric: true },
    { key: 'joined', header: 'Joined', cell: (row) => formatDate(row.joiningDate), className: 'whitespace-nowrap' },
    {
      key: 'access',
      header: 'Access',
      cell: (row) => (row.user ? <Badge tone={row.user.role === 'EMPLOYEE' ? 'neutral' : 'primary'}>{formatEnum(row.user.role)}</Badge> : <span className="whitespace-nowrap text-muted">No login</span>)
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (row) => (
        <RowMenu label={`Actions for ${row.fullName}`}>
          <MenuItem icon={Pencil} onSelect={() => openDrawer(row)}>
            Edit
          </MenuItem>
          <MenuItem icon={FileText} onSelect={() => navigate(`/documents?employee=${row.id}`)}>
            Documents
          </MenuItem>
          {row.id !== user.employeeId && (
            <MenuItem icon={Trash2} danger onSelect={() => setDeleting(row)}>
              Delete
            </MenuItem>
          )}
        </RowMenu>
      )
    }
  ];

  return (
    <>
      <PageHeader
        title="Employees"
        description={employees.data ? `${plural(employees.data.length, 'person', 'people')} on record` : 'Everyone on record'}
        actions={
          <Button icon={UserPlus} onClick={() => openDrawer()} data-testid="employee-add-button">
            Add employee
          </Button>
        }
      />
      <Panel flush>
        <div className="flex flex-wrap gap-3 border-b p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-3 text-muted" aria-hidden />
            <input
              type="search"
              aria-label="Search by name, email or designation"
              placeholder="Search name, email or designation"
              data-testid="employee-search"
              className="control pl-9"
              value={filters.search}
              onChange={(event) => setParam('search', event.target.value)}
            />
          </div>
          <select aria-label="Department" className="control w-full sm:w-52" value={filters.department} onChange={(event) => setParam('department', event.target.value)}>
            <option value="">All departments</option>
            {departments.data?.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
          <select aria-label="Access" className="control w-full sm:w-40" value={filters.role} onChange={(event) => setParam('role', event.target.value)}>
            <option value="">All access</option>
            <EnumOptions values={['EMPLOYEE', 'MANAGER', 'ADMIN']} />
            <option value="NONE">No login</option>
          </select>
          {isFiltered && (
            <Button variant="ghost" onClick={() => setParams({}, { replace: true })}>
              Clear filters
            </Button>
          )}
        </div>
        <DataTable
          caption="Employees"
          testId="employee-table"
          columns={columns}
          rows={visible?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
          query={employees}
          empty={
            isFiltered ? (
              <EmptyState title="Nobody matches these filters" action={<Button variant="secondary" size="sm" onClick={() => setParams({})}>Clear filters</Button>} />
            ) : (
              <EmptyState title="No employees yet" action={<Button size="sm" onClick={() => openDrawer()}>Add employee</Button>} />
            )
          }
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={visible?.length ?? 0} onChange={(next) => setParam('page', String(next))} />
      </Panel>

      <EmployeeDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} employee={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.fullName}?`}
        confirmLabel="Delete employee"
        loading={remove.isPending}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(undefined) })}
      >
        This permanently removes their login, attendance, leave, salary and documents. It is not possible once they have a
        finalized payslip.
      </ConfirmDialog>
    </>
  );
}
