import type { FinancialRecord } from '../types/models';
import type { PlaceStatItem, PlaceStatistics } from '../types/places';
import { fromCents, toCents } from './groups';
import { textKey } from './string';

export interface PlaceRecords {
  place: string | null;
  totalAmount?: number;
  records: FinancialRecord[];
}

export const averageAmount = ({ totalAmount, recordCount }: PlaceStatItem): number =>
  fromCents(Math.round(toCents(totalAmount) / recordCount));

/** How many records a place has in the statistics, whatever the case it is written in there. */
export const countVisits = ({ places }: PlaceStatistics, place: string): number =>
  places.find((item) => textKey(item.place) === textKey(place))?.recordCount ?? 0;

/** Puts the records under their places, the largest total first or last, and those without a place at the end. A total that counts other records is left out. */
export function groupByPlace(records: FinancialRecord[], { places, withoutPlace }: PlaceStatistics, smallestFirst: boolean): PlaceRecords[] {
  const groups = new Map<string, FinancialRecord[]>();
  records.forEach((record) => {
    const key = textKey(record.place ?? '');
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });

  const totals = [...(smallestFirst ? [...places].reverse() : places), { ...withoutPlace, place: null }];
  const counted = totals.map((item) => ({ ...item, key: textKey(item.place ?? '') }));
  const countedKeys = new Set(counted.map(({ key }) => key));
  const uncounted = [...groups.keys()].filter((key) => !countedKeys.has(key));

  const toGroup = (key: string, total?: { recordCount: number; totalAmount: number }): PlaceRecords[] => {
    const found = groups.get(key);
    if (!found) return [];
    const isCurrent = total?.recordCount === found.length;
    return [{ place: found[0].place ?? null, totalAmount: isCurrent ? total?.totalAmount : undefined, records: found }];
  };

  return [
    ...uncounted.flatMap((key) => toGroup(key)),
    ...counted.flatMap((item) => toGroup(item.key, item)),
  ];
}
