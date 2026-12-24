import { Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog, Drawer } from '@/components/ui/Dialog';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { Panel } from '@/components/ui/Panel';
import { EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FilterTabs } from '@/components/ui/Tabs';
import { useUser } from '@/features/auth/session';
import { formatEnum, plural } from '@/lib/format';
import type { Candidate, JobOpening } from '@/lib/types';
import { useDeleteCandidate, useDeleteJob, useJobs } from './api';
import { CandidateForm, JobForm } from './forms';
import { PipelineBoard } from './PipelineBoard';

type Editing = { kind: 'job'; job?: JobOpening } | { kind: 'candidate'; candidate?: Candidate };
type Deleting = { kind: 'job'; job: JobOpening } | { kind: 'candidate'; candidate: Candidate };

export default function RecruitmentPage() {
  const isAdmin = useUser().role === 'ADMIN';
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'openings' ? 'openings' : 'candidates';
  const jobId = params.get('job') ?? '';
  const [editing, setEditing] = useState<Editing>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleting, setDeleting] = useState<Deleting>();
  const jobs = useJobs();
  const deleteJob = useDeleteJob();
  const deleteCandidate = useDeleteCandidate();

  function edit(target: Editing) {
    setEditing(target);
    setDrawerOpen(true);
  }

  function confirmDelete() {
    const done = { onSettled: () => setDeleting(undefined) };
    if (deleting?.kind === 'job') deleteJob.mutate(deleting.job.id, done);
    if (deleting?.kind === 'candidate') deleteCandidate.mutate(deleting.candidate.id, done);
  }

  const jobColumns: Column<JobOpening>[] = [
    {
      key: 'title',
      header: 'Opening',
      cell: (row) => (
        <div className="min-w-[200px]">
          <div className="font-semibold">{row.title}</div>
          <div className="text-[13px] text-muted">{row.department.name}</div>
        </div>
      )
    },
    { key: 'location', header: 'Location', cell: (row) => row.location },
    { key: 'type', header: 'Type', cell: (row) => formatEnum(row.employmentType), className: 'whitespace-nowrap' },
    { key: 'candidates', header: 'Candidates', cell: (row) => row._count.candidates, numeric: true, align: 'right' },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> }
  ];
  if (isAdmin) {
    jobColumns.push({
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (row) => (
        <RowMenu label={`Actions for ${row.title}`}>
          <MenuItem icon={Pencil} onSelect={() => edit({ kind: 'job', job: row })}>
            Edit
          </MenuItem>
          <MenuItem icon={Trash2} danger onSelect={() => setDeleting({ kind: 'job', job: row })}>
            Delete
          </MenuItem>
        </RowMenu>
      )
    });
  }

  const job = editing?.kind === 'job' ? editing.job : undefined;
  const candidate = editing?.kind === 'candidate' ? editing.candidate : undefined;
  const drawerTitle = editing?.kind === 'job' ? (job ? 'Edit opening' : 'Add opening') : candidate ? candidate.fullName : 'Add candidate';

  return (
    <div data-testid="recruitment-page">
      <PageHeader
        title="Recruitment"
        description="Openings and the people applying for them."
        actions={
          <>
            {isAdmin && (
              <Button variant="secondary" icon={Plus} onClick={() => edit({ kind: 'job' })}>
                Add opening
              </Button>
            )}
            <Button icon={UserPlus} onClick={() => edit({ kind: 'candidate' })}>
              Add candidate
            </Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label="View"
          value={view}
          onChange={(next) => setParams(next === 'openings' ? { view: next } : {}, { replace: true })}
          options={[
            { value: 'candidates', label: 'Candidates' },
            { value: 'openings', label: 'Openings', count: jobs.data?.length }
          ]}
        />
        {view === 'candidates' && (
          <select aria-label="Opening" className="control w-full sm:w-72" value={jobId} onChange={(event) => setParams(event.target.value ? { job: event.target.value } : {}, { replace: true })}>
            <option value="">All openings</option>
            {jobs.data?.map((option) => (
              <option key={option.id} value={option.id}>
                {option.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {view === 'candidates' ? (
        <PipelineBoard
          jobId={jobId}
          onEdit={(target) => edit({ kind: 'candidate', candidate: target })}
          onDelete={isAdmin ? (target) => setDeleting({ kind: 'candidate', candidate: target }) : undefined}
        />
      ) : (
        <Panel flush>
          <DataTable caption="Job openings" testId="job-table" columns={jobColumns} rows={jobs.data} query={jobs} onRowClick={(row) => setParams({ job: String(row.id) })} empty={<EmptyState title="No openings yet" description="Add an opening before adding candidates." />} />
        </Panel>
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={drawerTitle}>
        {editing?.kind === 'job' ? <JobForm key={job?.id} job={job} onDone={() => setDrawerOpen(false)} /> : <CandidateForm key={candidate?.id} candidate={candidate} onDone={() => setDrawerOpen(false)} />}
      </Drawer>
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.kind === 'job' ? deleting.job.title : deleting?.candidate.fullName}?`}
        confirmLabel={deleting?.kind === 'job' ? 'Delete opening' : 'Delete candidate'}
        loading={deleteJob.isPending || deleteCandidate.isPending}
        onClose={() => setDeleting(undefined)}
        onConfirm={confirmDelete}
      >
        {deleting?.kind === 'job'
          ? `This also deletes ${plural(deleting.job._count.candidates, 'candidate')}. To keep them, set the opening to closed instead.`
          : 'Their contact details and notes are removed permanently.'}
      </ConfirmDialog>
    </div>
  );
}
