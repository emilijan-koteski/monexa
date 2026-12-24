import { format, set } from 'date-fns';

const API_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Writes a local date the way the API stores it: the user's own clock time marked as UTC, so its day never shifts. */
export const toApiDateTime = (date: Date): string => format(date, "yyyy-MM-dd'T'HH:mm:ss'Z'");

/** Reads an API date back as the same clock time in the local zone; the inverse of toApiDateTime. */
export function fromApiDateTime(value: string): Date {
  const stored = new Date(value);
  return new Date(
    stored.getUTCFullYear(),
    stored.getUTCMonth(),
    stored.getUTCDate(),
    stored.getUTCHours(),
    stored.getUTCMinutes(),
    stored.getUTCSeconds(),
  );
}

export const toApiDay = (date: Date): string => format(date, 'yyyy-MM-dd');

/** Turns an API date (stored as 12:00 UTC) into a local Date on the same calendar day. */
export function fromApiDay(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Accepts only a real calendar day written as yyyy-MM-dd, not a full timestamp. */
export const isApiDay = (value: string | null): value is string =>
  value !== null && API_DAY_PATTERN.test(value) && toApiDay(fromApiDay(value)) === value;

/** The given day at the current clock time, which keeps records added to another day in the order they were entered. */
export const atCurrentTime = (day: Date): Date => {
  const now = new Date();
  return set(day, { hours: now.getHours(), minutes: now.getMinutes(), seconds: now.getSeconds() });
};
