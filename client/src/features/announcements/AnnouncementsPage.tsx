import { zodResolver } from '@hookform/resolvers/zod';
import { Megaphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { SelectField, TextareaField, TextField } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, ErrorState, FormError, Skeleton } from '@/components/ui/States';
import { useDepartments } from '@/features/departments/api';
import { today } from '@/lib/dates';
import type { Announcement } from '@/lib/types';
import { AnnouncementItem } from './AnnouncementItem';
import { useAnnouncements, useDeleteAnnouncement, usePostAnnouncement } from './api';

const schema = z.object({
  title: z.string().trim().min(2, 'Enter a title').max(200, 'Keep the title under 200 characters'),
  body: z.string().trim().min(2, 'Write a message').max(5000, 'Keep the message under 5,000 characters'),
  departmentId: z.string(),
  expiresAt: z.string()
});

export default function AnnouncementsPage() {
  const announcements = useAnnouncements();
  const remove = useDeleteAnnouncement();
  const [deleting, setDeleting] = useState<Announcement>();

  return (
    <>
      <PageHeader title="Announcements" description="Notices shown on everyone's dashboard, or on one department's." />
      <div className="grid items-start gap-6 xl:grid-cols-[380px_1fr]">
        <Panel title="Post an announcement">
          <AnnouncementForm />
        </Panel>
        <Panel title="Showing now" flush>
          {announcements.error && !announcements.data ? (
            <ErrorState error={announcements.error} onRetry={announcements.refetch} />
          ) : announcements.isPending ? (
            <div className="p-5">
              <Skeleton className="h-12 w-full" />
            </div>
          ) : announcements.data?.length === 0 ? (
            <EmptyState icon={Megaphone} title="Nothing posted" description="Active announcements are listed here until they expire." />
          ) : (
            <ul className="divide-y" data-testid="announcement-list">
              {announcements.data?.map((announcement) => (
                <li key={announcement.id} className="flex items-start gap-3 px-5 py-4" data-testid="announcement-row">
                  <AnnouncementItem announcement={announcement} />
                  <IconButton icon={Trash2} label={`Delete ${announcement.title}`} onClick={() => setDeleting(announcement)} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this announcement?"
        confirmLabel="Delete announcement"
        loading={remove.isPending}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(undefined) })}
      >
        “{deleting?.title}” disappears from every dashboard straight away.
      </ConfirmDialog>
    </>
  );
}

function AnnouncementForm() {
  const departments = useDepartments();
  const post = usePostAnnouncement();
  const { register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: '', body: '', departmentId: '', expiresAt: '' }
  });
  return (
    <form noValidate data-testid="announcement-form" className="space-y-4" onSubmit={handleSubmit((form) => post.mutate(form, { onSuccess: () => reset() }))}>
      <TextField label="Title" required error={formState.errors.title?.message} data-testid="announcement-title-input" {...register('title')} />
      <TextareaField label="Message" required rows={5} error={formState.errors.body?.message} data-testid="announcement-body-input" {...register('body')} />
      <SelectField label="Audience" data-testid="announcement-department-select" {...register('departmentId')}>
        <option value="">Everyone</option>
        {departments.data?.map((department) => (
          <option key={department.id} value={department.id}>
            {department.name}
          </option>
        ))}
      </SelectField>
      <TextField label="Last day to show" type="date" min={today()} hint="Leave blank to keep it up until deleted" {...register('expiresAt')} />
      <FormError message={post.error?.message} />
      <Button type="submit" className="w-full" loading={post.isPending} data-testid="announcement-submit-button">
        Post announcement
      </Button>
    </form>
  );
}
