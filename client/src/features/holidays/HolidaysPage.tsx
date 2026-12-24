import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarPlus, ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog, Dialog, DialogBody, DialogFooter } from '@/components/ui/Dialog';
import { TextField } from '@/components/ui/Field';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, FormError } from '@/components/ui/States';
import { currentMonth, daysUntil, formatWeekday, relativeDay, toDateInput } from '@/lib/dates';
import type { Holiday } from '@/lib/types';
import { useDeleteHoliday, useHolidays, useSaveHoliday } from './api';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a holiday name'),
  date: z.string().min(1, 'Choose a date')
});

export default function HolidaysPage() {
  const [year, setYear] = useState(() => currentMonth().year);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Holiday>();
  const [deleting, setDeleting] = useState<Holiday>();
  const holidays = useHolidays({ year });
  const remove = useDeleteHoliday();

  function openForm(holiday?: Holiday) {
    setEditing(holiday);
    setFormOpen(true);
  }

  const columns: Column<Holiday>[] = [
    { key: 'name', header: 'Holiday', cell: (row) => <span className="font-semibold">{row.name}</span> },
    { key: 'date', header: 'Date', cell: (row) => formatWeekday(row.date), className: 'whitespace-nowrap' },
    { key: 'when', header: 'When', cell: (row) => <span className="whitespace-nowrap text-muted">{daysUntil(row.date) < 0 ? 'Past' : relativeDay(row.date)}</span> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (row) => (
        <RowMenu label={`Actions for ${row.name}`}>
          <MenuItem icon={Pencil} onSelect={() => openForm(row)}>
            Edit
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
        title="Holidays"
        description="Paid days off. Payroll leaves them out of the month's working days."
        actions={
          <>
            <div className="flex h-10 items-center rounded-control border border-input bg-surface" role="group" aria-label="Year">
              <IconButton icon={ChevronLeft} label="Previous year" onClick={() => setYear(year - 1)} />
              <span className="numeric w-12 text-center font-semibold" aria-live="polite">
                {year}
              </span>
              <IconButton icon={ChevronRight} label="Next year" onClick={() => setYear(year + 1)} />
            </div>
            <Button icon={CalendarPlus} onClick={() => openForm()} data-testid="holiday-add-button">
              Add holiday
            </Button>
          </>
        }
      />
      <Panel flush>
        <DataTable caption={`Holidays in ${year}`} testId="holiday-table" columns={columns} rows={holidays.data} query={holidays} empty={<EmptyState title={`No holidays in ${year}`} description="Add them before running payroll for the year." />} />
      </Panel>

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit holiday' : 'Add holiday'}>
        <HolidayForm key={editing?.id} holiday={editing} onDone={() => setFormOpen(false)} />
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name}?`}
        confirmLabel="Delete holiday"
        loading={remove.isPending}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(undefined) })}
      >
        The day counts as a working day again the next time payroll is generated. Finalized payslips do not change.
      </ConfirmDialog>
    </>
  );
}

function HolidayForm({ holiday, onDone }: { holiday?: Holiday; onDone: () => void }) {
  const save = useSaveHoliday(holiday?.id);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: holiday?.name ?? '', date: holiday ? toDateInput(holiday.date) : '' }
  });
  return (
    <form noValidate data-testid="holiday-form" onSubmit={handleSubmit((form) => save.mutate(form, { onSuccess: onDone }))}>
      <DialogBody className="space-y-4">
        <TextField label="Name" required error={formState.errors.name?.message} data-testid="holiday-name-input" {...register('name')} />
        <TextField label="Date" type="date" required error={formState.errors.date?.message} data-testid="holiday-date-input" {...register('date')} />
        <FormError message={save.error?.message} />
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending} data-testid="holiday-save-button">
          {holiday ? 'Save changes' : 'Add holiday'}
        </Button>
      </DialogFooter>
    </form>
  );
}
