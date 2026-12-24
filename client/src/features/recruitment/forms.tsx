import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { DialogBody, DialogFooter } from '@/components/ui/Dialog';
import { EnumOptions, SelectField, TextareaField, TextField } from '@/components/ui/Field';
import { FormError } from '@/components/ui/States';
import { useDepartments } from '@/features/departments/api';
import type { Candidate, JobOpening } from '@/lib/types';
import { useJobs, useSaveCandidate, useSaveJob } from './api';
import { stages } from './stages';

const jobSchema = z.object({
  title: z.string().trim().min(2, 'Enter a job title'),
  departmentId: z.string().min(1, 'Choose a department'),
  location: z.string().trim().min(2, 'Enter a location'),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']),
  status: z.enum(['OPEN', 'ON_HOLD', 'CLOSED']),
  description: z.string().trim()
});

export function JobForm({ job, onDone }: { job?: JobOpening; onDone: () => void }) {
  const departments = useDepartments();
  const save = useSaveJob(job?.id);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(jobSchema),
    defaultValues: {
      title: job?.title ?? '',
      departmentId: String(job?.departmentId ?? ''),
      location: job?.location ?? 'Kathmandu',
      employmentType: job?.employmentType ?? 'FULL_TIME',
      status: job?.status ?? 'OPEN',
      description: job?.description ?? ''
    }
  });
  const errors = formState.errors;
  return (
    <form noValidate data-testid="job-form" className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit((form) => save.mutate(form, { onSuccess: onDone }))}>
      <DialogBody className="grid content-start gap-4 sm:grid-cols-2">
        <TextField label="Job title" required fieldClassName="sm:col-span-2" error={errors.title?.message} {...register('title')} />
        <SelectField key={`departments-${departments.isSuccess}`} label="Department" required error={errors.departmentId?.message} {...register('departmentId')}>
          <option value="">Choose a department</option>
          {departments.data?.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </SelectField>
        <TextField label="Location" required error={errors.location?.message} {...register('location')} />
        <SelectField label="Employment type" {...register('employmentType')}>
          <EnumOptions values={['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']} />
        </SelectField>
        <SelectField label="Status" {...register('status')}>
          <EnumOptions values={['OPEN', 'ON_HOLD', 'CLOSED']} />
        </SelectField>
        <TextareaField label="Description" rows={6} fieldClassName="sm:col-span-2" {...register('description')} />
        <div className="sm:col-span-2">
          <FormError message={save.error?.message} />
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {job ? 'Save changes' : 'Add opening'}
        </Button>
      </DialogFooter>
    </form>
  );
}

const candidateSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name'),
  email: z.string().trim().pipe(z.email('Enter a valid email address')),
  phone: z.string().trim(),
  source: z.string().trim(),
  jobOpeningId: z.string().min(1, 'Choose an opening'),
  stage: z.enum(stages),
  notes: z.string().trim()
});

export function CandidateForm({ candidate, onDone }: { candidate?: Candidate; onDone: () => void }) {
  const jobs = useJobs();
  const save = useSaveCandidate(candidate?.id);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(candidateSchema),
    defaultValues: {
      fullName: candidate?.fullName ?? '',
      email: candidate?.email ?? '',
      phone: candidate?.phone ?? '',
      source: candidate?.source ?? '',
      jobOpeningId: String(candidate?.jobOpeningId ?? ''),
      stage: candidate?.stage ?? 'APPLIED',
      notes: candidate?.notes ?? ''
    }
  });
  const errors = formState.errors;
  // A closed opening takes no new candidates, but must stay selectable for those already in it.
  const openings = jobs.data?.filter((job) => job.status !== 'CLOSED' || job.id === candidate?.jobOpeningId);
  return (
    <form noValidate data-testid="candidate-form" className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit((form) => save.mutate(form, { onSuccess: onDone }))}>
      <DialogBody className="grid content-start gap-4 sm:grid-cols-2">
        <TextField label="Full name" required fieldClassName="sm:col-span-2" error={errors.fullName?.message} {...register('fullName')} />
        <TextField label="Email" type="email" required error={errors.email?.message} {...register('email')} />
        <TextField label="Phone" type="tel" {...register('phone')} />
        <SelectField key={`jobs-${jobs.isSuccess}`} label="Opening" required fieldClassName="sm:col-span-2" error={errors.jobOpeningId?.message} {...register('jobOpeningId')}>
          <option value="">Choose an opening</option>
          {openings?.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title}
            </option>
          ))}
        </SelectField>
        <SelectField label="Stage" {...register('stage')}>
          <EnumOptions values={stages} />
        </SelectField>
        <TextField label="Source" placeholder="Referral, LinkedIn…" {...register('source')} />
        <TextareaField label="Notes" rows={5} fieldClassName="sm:col-span-2" {...register('notes')} />
        <div className="sm:col-span-2">
          <FormError message={save.error?.message} />
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {candidate ? 'Save changes' : 'Add candidate'}
        </Button>
      </DialogFooter>
    </form>
  );
}
