import { TriangleAlert } from 'lucide-react';
import { relativeDay } from '@/lib/dates';
import { formatEnum, plural } from '@/lib/format';
import { EXPIRY_WINDOW_DAYS, useExpiringDocuments } from './api';

/** A warning that only takes up room when something is about to expire. */
export function ExpiringDocuments({ onSelect }: { onSelect: (employeeId: number) => void }) {
  const { data } = useExpiringDocuments();
  if (!data?.length) return null;
  return (
    <section className="mb-6 rounded-card border border-warning/30 bg-warning-soft p-4 text-warning-text" data-testid="expiring-documents">
      <h2 className="flex items-center gap-2 font-semibold">
        <TriangleAlert size={17} aria-hidden />
        {plural(data.length, 'document')} expiring within {EXPIRY_WINDOW_DAYS} days
      </h2>
      <ul className="mt-2 space-y-1 pl-[25px] text-[13px]">
        {data.map((document) => (
          <li key={document.id}>
            <button type="button" className="font-semibold underline underline-offset-2" onClick={() => onSelect(document.employeeId)}>
              {document.employee.fullName}
            </button>
            : {formatEnum(document.docType).toLowerCase()}, {document.expiryDate && relativeDay(document.expiryDate).toLowerCase()}
          </li>
        ))}
      </ul>
    </section>
  );
}
