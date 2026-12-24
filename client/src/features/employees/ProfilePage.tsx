import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { FormError } from '@/components/ui/States';
import { useUser } from '@/features/auth/session';
import { formatDate } from '@/lib/dates';
import { useUpdateContact } from './api';

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address')),
  phone: z.string().trim().max(30, 'Phone must be at most 30 characters')
});

export default function ProfilePage() {
  const { employee, username } = useUser();
  const save = useUpdateContact(employee.id);
  const { register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: employee.email, phone: employee.phone ?? '' }
  });

  const details = [
    ['Department', employee.department.name],
    ['Reports to', employee.manager?.fullName ?? 'Nobody'],
    ['Joined', formatDate(employee.joiningDate)],
    ['Username', username]
  ];

  return (
    <>
      <PageHeader title="Profile" description="Keep your contact details current. HR maintains everything else." />
      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <Panel>
          <div className="flex items-center gap-4">
            <Avatar name={employee.fullName} className="size-14 text-lg" />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">{employee.fullName}</h2>
              <p className="text-muted">{employee.designation}</p>
            </div>
          </div>
          <dl className="mt-5 divide-y border-t">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3 last:pb-0">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Contact details">
          <form
            noValidate
            data-testid="profile-form"
            className="max-w-xl space-y-4"
            onSubmit={handleSubmit((contact) => save.mutate(contact, { onSuccess: () => reset(contact) }))}
          >
            <TextField label="Email" type="email" required error={formState.errors.email?.message} {...register('email')} />
            <TextField label="Phone" type="tel" error={formState.errors.phone?.message} {...register('phone')} />
            <FormError message={save.error?.message} />
            <Button type="submit" loading={save.isPending} disabled={!formState.isDirty}>
              Save changes
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
