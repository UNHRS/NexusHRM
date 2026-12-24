/**
 * Calendar dates travel as midnight UTC and are formatted in UTC. Instants such
 * as check-in times are formatted in the company's time zone, so everyone sees
 * the same clock whatever their own device is set to.
 */
const TIME_ZONE = import.meta.env.VITE_APP_TIMEZONE || 'Asia/Kathmandu';
const LOCALE = 'en-GB';
const DAY_MS = 86_400_000;

const isoDate = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const dayFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const dayMonthFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: 'numeric', month: 'short' });
const weekdayFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
const fullDateFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', month: 'long', year: 'numeric' });
const shortMonthFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
const timestampFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export interface Month {
  month: number;
  year: number;
}

/** 'YYYY-MM-DD' part of an API date. */
export const toDateInput = (value: string) => value.slice(0, 10);
export const today = () => isoDate.format(new Date());
/** The company's calendar date at an instant. */
export const localDateOf = (instant: string) => isoDate.format(new Date(instant));

export const formatDate = (value: string) => dayFormat.format(new Date(value));
export const formatWeekday = (value: string) => weekdayFormat.format(new Date(value));
export const formatFullDate = (value: string) => fullDateFormat.format(new Date(value));
export const formatTime = (value: string | null) => (value ? timeFormat.format(new Date(value)) : '–');
export const formatTimestamp = (value: string) => timestampFormat.format(new Date(value));

export function formatDateRange(start: string, end: string) {
  if (toDateInput(start) === toDateInput(end)) return formatDate(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${sameYear ? dayMonthFormat.format(new Date(start)) : formatDate(start)} – ${formatDate(end)}`;
}

/** Calendar days from start to end, both included. */
export function countDays(start: string, end: string) {
  return Math.round((Date.parse(toDateInput(end)) - Date.parse(toDateInput(start))) / DAY_MS) + 1;
}

export function daysUntil(date: string) {
  return countDays(today(), date) - 1;
}

export function relativeDay(date: string) {
  const days = daysUntil(date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export function hoursWorked(checkIn: string | null, checkOut: string | null) {
  if (!checkIn || !checkOut) return '–';
  const minutes = Math.max(0, Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 60_000));
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

export function currentMonth(): Month {
  const [year, month] = today().split('-').map(Number);
  return { month, year };
}

export const formatMonth = ({ month, year }: Month) => monthFormat.format(Date.UTC(year, month - 1, 1));
export const formatShortMonth = ({ month, year }: Month) => shortMonthFormat.format(Date.UTC(year, month - 1, 1));

export function shiftMonth({ month, year }: Month, by: number): Month {
  const date = new Date(Date.UTC(year, month - 1 + by, 1));
  return { month: date.getUTCMonth() + 1, year: date.getUTCFullYear() };
}

/** Every date of the month as 'YYYY-MM-DD'. */
export function datesOf({ month, year }: Month) {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: days }, (_, index) => `${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`);
}

export function monthBounds(month: Month) {
  const dates = datesOf(month);
  return { from: dates[0], to: dates[dates.length - 1] };
}

export const isWeeklyOff = (date: string) => new Date(date).getUTCDay() === 6;
