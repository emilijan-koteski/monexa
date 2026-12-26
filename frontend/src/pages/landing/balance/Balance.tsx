import './balance.scss';
import { type CSSProperties, useEffect, useRef } from 'react';
import { useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { Currency } from '../../../enums/Currency';
import { formatRoundedAmount } from '../../../utils/budgets';
import { convertSample } from '../sampleMonth';
import { useCountTo } from './useCountTo';

const SPLASH_MS = 1600;
const SPLASH_PER_SHARE = 9;
const HIGHEST_SPLASH = 3.2;

interface BalanceProps {
  left: number;
  budget: number;
  homeCurrency: Currency;
  shownCurrency: Currency;
  started: boolean;
  isFull: boolean;
}

/** The month's money as a liquid behind the page, with the amount that is left floating on its surface. */
function Balance({ left, budget, homeCurrency, shownCurrency, started, isFull }: BalanceProps) {
  const { t } = useTranslation();
  const animated = !useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const countedLeft = useCountTo(left, animated);
  const waveRef = useRef<HTMLDivElement>(null);
  const previousLevel = useRef(1);
  const level = left / budget;

  const show = (amount: number) => formatRoundedAmount(convertSample(amount, homeCurrency, shownCurrency), shownCurrency);

  useEffect(() => {
    const change = Math.abs(previousLevel.current - level);
    previousLevel.current = level;
    if (change === 0 || !animated) {
      return;
    }
    const height = Math.min(HIGHEST_SPLASH, 1 + change * SPLASH_PER_SHARE);
    waveRef.current?.animate(
      [
        { transform: 'scaleY(1)' },
        { transform: `scaleY(${height})`, offset: 0.2 },
        { transform: `scaleY(${1 + (height - 1) / 3})`, offset: 0.55 },
        { transform: 'scaleY(1)' },
      ],
      { duration: SPLASH_MS, easing: 'ease-out' },
    );
  }, [level, animated]);

  return (
    <div className="landing-balance" style={{ '--level': level } as CSSProperties}>
      <div className="balance-liquid" aria-hidden="true">
        <div className="balance-splash" ref={waveRef}>
          <div className="balance-wave" />
        </div>
      </div>
      <div className={`balance-float ${started ? 'started' : ''}`}>
        <span className="balance-wordmark" aria-hidden="true">{t('APP_TITLE')}</span>
        <p className="balance-text">
          <strong className="balance-amount">{show(countedLeft)}</strong>
          <span className="balance-caption">
            {isFull ? t('LANDING_TO_SPEND') : t('LANDING_LEFT_OF', { amount: show(budget) })}
          </span>
        </p>
      </div>
    </div>
  );
}

export default Balance;
