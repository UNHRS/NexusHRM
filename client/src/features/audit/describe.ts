import { formatMonth } from '@/lib/dates';
import { formatEnum } from '@/lib/format';
import type { AuditEntry } from '@/lib/types';

/** Actions as they read after a person's name. New actions fall back to their code. */
const phrases: Record<string, string> = {
  EMPLOYEE_CREATED: 'added employee',
  EMPLOYEE_UPDATED: 'updated employee',
  EMPLOYEE_DELETED: 'deleted employee',
  LEAVE_APPROVED: 'approved leave for',
  LEAVE_REJECTED: 'rejected leave for',
  PAYROLL_FINALIZED: 'finalized payroll for',
  ANNOUNCEMENT_CREATED: 'posted announcement',
  ANNOUNCEMENT_DELETED: 'deleted announcement',
  DOCUMENT_UPLOADED: 'uploaded a document for',
  DOCUMENT_DELETED: 'deleted a document'
};

export const describeAction = (action: string) => phrases[action] ?? formatEnum(action).toLowerCase();

/** The most recognisable name for what was acted on. */
export function describeTarget({ metadata, targetType, targetId }: AuditEntry) {
  if (metadata?.employeeName) return String(metadata.employeeName);
  if (metadata?.title) return `“${metadata.title}”`;
  if (metadata?.month && metadata.year) return formatMonth({ month: Number(metadata.month), year: Number(metadata.year) });
  return `${targetType} #${targetId}`;
}
