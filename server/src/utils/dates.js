import { config } from '../config.js';

/**
 * Calendar dates (attendance days, leave ranges, holidays) are stored in DATE
 * columns, which Prisma represents as midnight UTC. "Today" and "late" are
 * decided in the company's time zone, never in the server's.
 */
export const DAY_MS = 24 * 60 * 60 * 1000;

const localDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: config.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

const localTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: config.timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

/** 'YYYY-MM-DD' -> midnight UTC on that date. */
export function parseDateOnly(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

/** Date -> 'YYYY-MM-DD' (UTC). */
export function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

/** The company's current calendar date. */
export function todayDate(now = new Date()) {
  return parseDateOnly(localDateFormat.format(now));
}

export function isLateCheckIn(now = new Date()) {
  return localTimeFormat.format(now) > config.lateAfter;
}

/** The instant at which a calendar date begins in the company's time zone. */
export function startOfLocalDay(dateOnly) {
  const localWallClock = parseDateOnly(localDateFormat.format(dateOnly)).getTime() + localTimeOfDayMs(dateOnly);
  return new Date(dateOnly.getTime() - (localWallClock - dateOnly.getTime()));
}

function localTimeOfDayMs(instant) {
  const [hours, minutes] = localTimeFormat.format(instant).split(':').map(Number);
  return (hours * 60 + minutes) * 60 * 1000;
}

/** First day of the month and first day of the next one: [from, to). */
export function monthRange(month, year) {
  return { from: new Date(Date.UTC(year, month - 1, 1)), to: new Date(Date.UTC(year, month, 1)) };
}

/** Every date in [from, to). */
export function eachDate(from, to) {
  const dates = [];
  for (let date = from; date < to; date = addDays(date, 1)) dates.push(date);
  return dates;
}
