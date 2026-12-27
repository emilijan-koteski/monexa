import type { TFunction } from 'i18next';
import { CategoryType } from '../enums/CategoryType';
import type { Challenge } from '../types/challenges';
import type { Category } from '../types/models';
import type { PeriodComparison } from '../types/periods';
import { type CategoryUsage, getCategoryUsage } from './frequency';

export const MIN_CHALLENGE_LIMIT = 1;
export const MAX_CHALLENGE_LIMIT = 999;

export interface ChallengeOption extends CategoryUsage {
  category: Category;
}

export const getChallengeCategory = (challenge: Challenge, categories: Category[]): Category | undefined =>
  categories.find(({ id }) => id === challenge.categoryId);

/** The name of the category, or a general word while a category made on another device is still being loaded. */
export const getChallengeTitle = (challenge: Challenge, categories: Category[], t: TFunction): string =>
  getChallengeCategory(challenge, categories)?.name ?? t('CATEGORY');

const byPreviousFrequency = (a: ChallengeOption, b: ChallengeOption): number =>
  b.previousCount - a.previousCount || b.count - a.count || a.category.name.localeCompare(b.category.name);

/** The expense categories that have no challenge for the compared period yet, in the order the user gave them. */
export function getChallengeOptions(comparison: PeriodComparison, categories: Category[], challenges: Challenge[]): ChallengeOption[] {
  const taken = new Set(challenges.filter(({ period }) => period === comparison.period).map(({ categoryId }) => categoryId));
  return categories
    .filter(({ id, type }) => type === CategoryType.EXPENSE && !taken.has(id))
    .map((category) => ({ category, ...getCategoryUsage(comparison, category.id) }));
}

/** The category used most often in the previous period, which a new challenge starts with. */
export const getMostFrequent = (options: ChallengeOption[]): ChallengeOption | undefined =>
  [...options].sort(byPreviousFrequency)[0];

/** One time less than in the previous period, but no fewer than are already counted now. */
export const suggestChallengeLimit = ({ count, previousCount }: CategoryUsage): number =>
  Math.min(Math.max(MIN_CHALLENGE_LIMIT, previousCount - 1, count), MAX_CHALLENGE_LIMIT);
