import { format } from 'date-fns';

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
