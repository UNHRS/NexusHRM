import { CalendarOff } from 'lucide-react';
import { Panel } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/States';
import { AnnouncementItem } from '@/features/announcements/AnnouncementItem';
import { useAnnouncements } from '@/features/announcements/api';
import { useHolidays } from '@/features/holidays/api';
import { formatWeekday, relativeDay, today } from '@/lib/dates';

const SHOWN = 3;

/** Shared by all three dashboards: what has been announced, and the next days off. */
export function NoticePanels() {
  const announcements = useAnnouncements();
  const holidays = useHolidays({ from: today() });
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
      <Panel title="Announcements" flush>
        {announcements.isPending ? (
          <Skeleton className="m-5 h-16" />
        ) : announcements.data?.length ? (
          <ul className="divide-y" data-testid="dashboard-announcements">
            {announcements.data.slice(0, SHOWN).map((announcement) => (
              <li key={announcement.id} className="px-5 py-4">
                <AnnouncementItem announcement={announcement} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-muted">Nothing new right now.</p>
        )}
      </Panel>
      <Panel title="Upcoming holidays" flush>
        {holidays.isPending ? (
          <Skeleton className="m-5 h-16" />
        ) : holidays.data?.length ? (
          <ul className="divide-y">
            {holidays.data.slice(0, SHOWN).map((holiday) => (
              <li key={holiday.id} className="flex items-center gap-3 px-5 py-3.5">
                <CalendarOff size={17} className="shrink-0 text-muted" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{holiday.name}</div>
                  <div className="text-[13px] text-muted">{formatWeekday(holiday.date)}</div>
                </div>
                <span className="whitespace-nowrap text-[13px] text-muted">{relativeDay(holiday.date)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-muted">None scheduled yet.</p>
        )}
      </Panel>
    </div>
  );
}
