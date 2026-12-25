import { useEffect, useRef } from 'react';
import { Stack } from '@mui/material';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { toast, type Id } from 'react-toastify';
import { ChallengeStatus } from '../enums/ChallengeStatus';
import { useCategories } from '../services/categoryService';
import { useChallenges } from '../services/challengeService';
import type { Challenge } from '../types/challenges';
import type { Category } from '../types/models';
import { getChallengeTitle } from '../utils/challenges';

const REMINDER_DURATION_MS = 6000;

interface Reminder {
  toastId: Id;
  challengeIds: number[];
}

const hasRisen = (before: Challenge, now: Challenge): boolean =>
  before.current.periodStart === now.current.periodStart && now.current.count > before.current.count;

function reminderText(challenge: Challenge, categories: Category[], t: TFunction): string {
  const { count, limit, left, status } = challenge.current;
  return t(`CHALLENGE_REMINDER_${status}`, {
    name: getChallengeTitle(challenge, categories, t),
    used: count,
    limit,
    period: t(`CHALLENGE_THIS_${challenge.period}`),
    left: Math.abs(left),
  });
}

/** Shows how a challenge stands when fresh data counts more times than before; mount it once, in the app layout. */
export function useChallengeReminders(): void {
  const { t } = useTranslation();
  const { data: challenges } = useChallenges();
  const { data: categories } = useCategories();
  const lastSeen = useRef<Challenge[]>([]);
  const lastReminder = useRef<Reminder>(null);

  useEffect(() => {
    if (!challenges || !categories) {
      return;
    }
    const earlier = lastSeen.current;
    lastSeen.current = challenges;

    const risen = challenges.filter((challenge) => {
      const before = earlier.find(({ id }) => id === challenge.id);
      return challenge.reminders && before !== undefined && hasRisen(before, challenge);
    });
    if (risen.length === 0) {
      return;
    }
    const challengeIds = risen.map(({ id }) => id);
    if (lastReminder.current?.challengeIds.every((id) => challengeIds.includes(id))) {
      toast.dismiss(lastReminder.current.toastId);
    }
    const show = risen.every(({ current }) => current.status === ChallengeStatus.OK) ? toast.info : toast.warning;
    const toastId = show(
      () => (
        <Stack gap={0.5}>
          {risen.map((challenge) => <span key={challenge.id}>{reminderText(challenge, categories, t)}</span>)}
        </Stack>
      ),
      { autoClose: REMINDER_DURATION_MS },
    );
    lastReminder.current = { toastId, challengeIds };
  }, [challenges, categories, t]);
}
