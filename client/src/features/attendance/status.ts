import type { Attendance, AttendanceStatus } from '@/lib/types';

export const attendanceStatuses: AttendanceStatus[] = ['PRESENT', 'LATE', 'HALF_DAY', 'ABSENT'];

export const statusColor: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-success',
  LATE: 'bg-warning',
  HALF_DAY: 'bg-muted',
  ABSENT: 'bg-destructive'
};

export function countByStatus(rows: Attendance[] = []) {
  const counts: Record<AttendanceStatus, number> = { PRESENT: 0, LATE: 0, HALF_DAY: 0, ABSENT: 0 };
  for (const row of rows) counts[row.status] += 1;
  return counts;
}
