import { BudgetPeriod } from '../enums/BudgetPeriod.ts';
import { ChallengeStatus } from '../enums/ChallengeStatus.ts';
import type { PeriodDays } from './periods.ts';

export type ChallengeRepeat = BudgetPeriod.WEEKLY | BudgetPeriod.MONTHLY;

export interface LimitedChallengePeriod extends PeriodDays {
  count: number;
  limit: number;
  left: number;
  status: ChallengeStatus;
}

export interface UnlimitedChallengePeriod extends PeriodDays {
  count: number;
  limit: null;
  left: null;
  status: null;
}

export type ChallengePeriod = LimitedChallengePeriod | UnlimitedChallengePeriod;

export interface CurrentChallengePeriod extends LimitedChallengePeriod {
  daysLeft: number;
}

export interface Challenge {
  id: number;
  categoryId: number;
  period: ChallengeRepeat;
  reminders: boolean;
  current: CurrentChallengePeriod;
}

export interface ChallengeDetails extends Challenge {
  startedOn: string;
  history: ChallengePeriod[];
  results: { finished: number; kept: number };
}

export interface CreateChallengeRequest {
  categoryId: number;
  period: ChallengeRepeat;
  limit: number;
  reminders: boolean;
}

export type UpdateChallengeRequest = Partial<Pick<CreateChallengeRequest, 'limit' | 'reminders'>>;
