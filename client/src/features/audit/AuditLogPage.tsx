import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { SelectField, TextField } from '@/components/ui/Field';
import { Pagination } from '@/components/ui/Pagination';
import { Panel } from '@/components/ui/Panel';
import { EmptyState } from '@/components/ui/States';
import { useEmployees } from '@/features/employees/api';
import { formatTimestamp } from '@/lib/dates';
import { formatEnum } from '@/lib/format';
import type { AuditEntry } from '@/lib/types';
import { useAuditLog } from './api';
import { describeTarget } from './describe';

const PAGE_SIZE = 25;
const targetTypes = { Employee: 'Employees', LeaveRequest: 'Leave', PayrollRun: 'Payroll', Announcement: 'Announcements', EmployeeDocument: 'Documents' };
const noFilters = { targetType: '', actorId: '', from: '', to: '' };

const columns: Column<AuditEntry>[] = [
  { key: 'time', header: 'When', cell: (row) => formatTimestamp(row.createdAt), className: 'whitespace-nowrap text-muted tabular-nums' },
  { key: 'actor', header: 'Who', cell: (row) => <span className="font-semibold">{row.actor?.fullName ?? 'Former employee'}</span>, className: 'whitespace-nowrap' },
  { key: 'action', header: 'Action', cell: (row) => formatEnum(row.action), className: 'whitespace-nowrap' },
  { key: 'target', header: 'Subject', cell: describeTarget, className: 'min-w-[180px]' },
  { key: 'record', header: 'Record', cell: (row) => `${row.targetType} #${row.targetId}`, numeric: true, className: 'text-muted' }
];

export default function AuditLogPage() {
  const [filters, setFilters] = useState(noFilters);
  const [page, setPage] = useState(1);
  const log = useAuditLog({ ...filters, page, pageSize: PAGE_SIZE });
  const employees = useEmployees();
  const isFiltered = Object.values(filters).some(Boolean);

  function update(change: Partial<typeof noFilters>) {
    setFilters((current) => ({ ...current, ...change }));
    setPage(1);
  }

  return (
    <>
      <PageHeader title="Audit log" description="A permanent record of who did what. It cannot be edited." />
      <Panel flush>
        <div className="grid gap-4 border-b p-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_170px_170px_auto] xl:items-end">
          <SelectField label="Subject" value={filters.targetType} onChange={(event) => update({ targetType: event.target.value })} data-testid="audit-type-select">
            <option value="">Everything</option>
            {Object.entries(targetTypes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Who" value={filters.actorId} onChange={(event) => update({ actorId: event.target.value })}>
            <option value="">Anyone</option>
            {employees.data?.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.fullName}
              </option>
            ))}
          </SelectField>
          <TextField label="From" type="date" value={filters.from} onChange={(event) => update({ from: event.target.value })} />
          <TextField label="To" type="date" value={filters.to} onChange={(event) => update({ to: event.target.value })} />
          <Button variant="ghost" disabled={!isFiltered} onClick={() => update(noFilters)}>
            Clear filters
          </Button>
        </div>
        <DataTable
          caption="Audit log"
          testId="audit-table"
          columns={columns}
          rows={log.data?.items}
          query={log}
          empty={<EmptyState title={isFiltered ? 'No entries match these filters' : 'Nothing recorded yet'} />}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={log.data?.total ?? 0} onChange={setPage} />
      </Panel>
    </>
  );
}
