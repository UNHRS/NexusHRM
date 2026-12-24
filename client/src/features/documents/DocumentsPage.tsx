import { zodResolver } from '@hookform/resolvers/zod';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog, Dialog, DialogBody, DialogFooter } from '@/components/ui/Dialog';
import { EnumOptions, SelectField, TextField } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, FormError } from '@/components/ui/States';
import { Badge } from '@/components/ui/StatusBadge';
import { useUser } from '@/features/auth/session';
import { useEmployees } from '@/features/employees/api';
import { daysUntil, formatDate, localDateOf } from '@/lib/dates';
import { formatEnum } from '@/lib/format';
import type { EmployeeDocument } from '@/lib/types';
import { downloadUrl, EXPIRY_WINDOW_DAYS, useDeleteDocument, useDocuments, useUploadDocument } from './api';
import { ExpiringDocuments } from './ExpiringDocuments';

const DOCUMENT_TYPES = ['CITIZENSHIP', 'PASSPORT', 'CONTRACT', 'OFFER_LETTER', 'WORK_PERMIT', 'OTHER'];
const ACCEPTED_FILES = '.pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt';
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function Expiry({ date }: { date: string | null }) {
  if (!date) return <span className="text-muted">Never</span>;
  const days = daysUntil(date);
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      {formatDate(date)}
      {days < 0 ? <Badge tone="destructive">Expired</Badge> : days <= EXPIRY_WINDOW_DAYS && <Badge tone="warning">Expiring soon</Badge>}
    </span>
  );
}

/** Admins manage anyone's documents; everybody else can read their own. */
export default function DocumentsPage() {
  const user = useUser();
  const isAdmin = user.role === 'ADMIN';
  const [params, setParams] = useSearchParams();
  const employeeId = (isAdmin && Number(params.get('employee'))) || user.employeeId;
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<EmployeeDocument>();
  const documents = useDocuments(employeeId);
  const remove = useDeleteDocument();

  const columns: Column<EmployeeDocument>[] = [
    {
      key: 'file',
      header: 'File',
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-3 font-semibold">
          <FileText size={18} className="shrink-0 text-muted" aria-hidden />
          <span className="max-w-[320px] truncate" title={row.fileName}>
            {row.fileName}
          </span>
        </span>
      )
    },
    { key: 'type', header: 'Type', cell: (row) => formatEnum(row.docType), className: 'whitespace-nowrap' },
    { key: 'uploaded', header: 'Uploaded', cell: (row) => formatDate(localDateOf(row.uploadedAt)), className: 'whitespace-nowrap' },
    { key: 'expiry', header: 'Expires', cell: (row) => <Expiry date={row.expiryDate} /> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <a
            href={downloadUrl(row.id)}
            download
            aria-label={`Download ${row.fileName}`}
            title="Download"
            data-testid="document-download"
            className="grid size-9 place-items-center rounded-control text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <Download size={16} aria-hidden />
          </a>
          {isAdmin && <IconButton icon={Trash2} label={`Delete ${row.fileName}`} onClick={() => setDeleting(row)} />}
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Documents' : 'My documents'}
        description={isAdmin ? 'Identity, contract and permit files for each employee.' : 'Files HR keeps on record for you.'}
        actions={
          isAdmin && (
            <Button icon={Upload} onClick={() => setUploading(true)} data-testid="document-upload-button">
              Upload document
            </Button>
          )
        }
      />
      {isAdmin && <ExpiringDocuments onSelect={(id) => setParams({ employee: String(id) })} />}
      <Panel flush>
        {isAdmin && <EmployeePicker value={employeeId} onChange={(id) => setParams({ employee: id }, { replace: true })} />}
        <DataTable
          caption="Documents"
          testId="documents-table"
          columns={columns}
          rows={documents.data}
          query={documents}
          empty={<EmptyState icon={FileText} title="No documents on file" description={isAdmin ? 'Upload the first one for this employee.' : 'HR has not added any files for you yet.'} />}
        />
      </Panel>

      <Dialog open={uploading} onClose={() => setUploading(false)} title="Upload document" description="PDF, image, Word or text file, up to 10 MB.">
        <UploadForm employeeId={employeeId} onDone={() => setUploading(false)} />
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this document?"
        confirmLabel="Delete document"
        loading={remove.isPending}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(undefined) })}
      >
        {deleting?.fileName} is removed permanently and cannot be recovered.
      </ConfirmDialog>
    </>
  );
}

function EmployeePicker({ value, onChange }: { value: number; onChange: (id: string) => void }) {
  const employees = useEmployees();
  return (
    <div className="border-b p-4">
      <SelectField label="Employee" fieldClassName="max-w-sm" value={value} onChange={(event) => onChange(event.target.value)} data-testid="document-employee-select">
        {employees.data?.map((employee) => (
          <option key={employee.id} value={employee.id}>
            {employee.fullName}
          </option>
        ))}
      </SelectField>
    </div>
  );
}

const uploadSchema = z.object({
  docType: z.string(),
  expiryDate: z.string(),
  files: z
    .custom<FileList>()
    .refine((files) => files?.length === 1, 'Choose a file')
    .refine((files) => !files?.[0] || files[0].size <= MAX_FILE_SIZE, 'The file is larger than 10 MB')
});

function UploadForm({ employeeId, onDone }: { employeeId: number; onDone: () => void }) {
  const upload = useUploadDocument(employeeId);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(uploadSchema),
    defaultValues: { docType: DOCUMENT_TYPES[0], expiryDate: '' }
  });
  return (
    <form
      noValidate
      data-testid="document-form"
      onSubmit={handleSubmit(({ files, docType, expiryDate }) => upload.mutate({ file: files[0], docType, expiryDate }, { onSuccess: onDone }))}
    >
      <DialogBody className="space-y-4">
        <TextField
          label="File"
          type="file"
          required
          accept={ACCEPTED_FILES}
          error={formState.errors.files?.message}
          className="h-auto p-1.5 file:mr-3 file:h-7 file:rounded-badge file:border-0 file:bg-foreground/[0.07] file:px-3 file:text-[13px] file:font-semibold"
          data-testid="document-file-input"
          {...register('files')}
        />
        <SelectField label="Type" {...register('docType')}>
          <EnumOptions values={DOCUMENT_TYPES} />
        </SelectField>
        <TextField label="Expiry date" type="date" hint="Leave blank if it does not expire" {...register('expiryDate')} />
        <FormError message={upload.error?.message} />
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={upload.isPending} data-testid="document-save-button">
          Upload
        </Button>
      </DialogFooter>
    </form>
  );
}
