import { Badge } from '@/components/ui/StatusBadge';
import { formatDate, localDateOf } from '@/lib/dates';
import type { Announcement } from '@/lib/types';

/** Expiry is stored as the first moment it is hidden, so step back into its last day. */
function lastDay(expiresAt: string) {
  return localDateOf(new Date(Date.parse(expiresAt) - 1).toISOString());
}

export function AnnouncementItem({ announcement }: { announcement: Announcement }) {
  const { title, body, department, postedBy, createdAt, expiresAt } = announcement;
  return (
    <article className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 break-words font-semibold">{title}</h3>
        {department && <Badge>{department.name}</Badge>}
      </div>
      <p className="mt-1 max-w-prose whitespace-pre-line break-words leading-6 text-foreground/85">{body}</p>
      <p className="mt-1.5 text-[13px] text-muted">
        {postedBy?.fullName ?? 'Former employee'}, {formatDate(localDateOf(createdAt))}
        {expiresAt && `. Shown until ${formatDate(lastDay(expiresAt))}`}
      </p>
    </article>
  );
}
