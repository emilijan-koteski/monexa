import './landing-page.scss';
import { type MouseEvent, useMemo, useRef, useState } from 'react';
import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import CreatorCredit from '../../components/creator-credit/CreatorCredit';
import LanguageChange from '../../components/language-change/LanguageChange';
import { ENV } from '../../config/env';
import { publicPath } from '../../config/publicPages';
import type { Currency } from '../../enums/Currency';
import { Language } from '../../enums/Language';
import { changeLanguage } from '../../i18n';
import { formatExactAmount, formatRoundedAmount } from '../../utils/budgets';
import Balance from './balance/Balance';
import Chatbot from './chatbot/Chatbot';
import CurrencyChoice from './currency-choice/CurrencyChoice';
import LedgerLine from './ledger-line/LedgerLine';
import { getSampleMonth, type SampleNote } from './sampleMonth';
import { usePassedCount } from './usePassedCount';

const SOURCE_CODE_URL = 'https://github.com/emilijan-koteski/monexa';
const FACTS = ['BANK', 'PRICE', 'FRIENDS', 'AI', 'DATA', 'STORE'];
const MINUS = '\u2212';
const LANGUAGE_NAMES: Record<Language, string> = { [Language.EN]: 'English', [Language.MK]: 'Македонски' };

function SignUpActions() {
  const { t } = useTranslation();

  return (
    <div className="landing-actions">
      <Button component={RouterLink} to="/register" variant="contained" className="landing-sign-up">
        {t('LANDING_SIGN_UP')}
      </Button>
      <RouterLink to="/login" className="landing-link">{t('LANDING_HAVE_ACCOUNT')}</RouterLink>
    </div>
  );
}

/** A plain link to the page in the other language, which search engines can follow. */
function OtherLanguageLink() {
  const { i18n } = useTranslation();
  const other = i18n.language === Language.MK ? Language.EN : Language.MK;
  const code = other.toLowerCase();

  const openInOtherLanguage = (event: MouseEvent) => {
    event.preventDefault();
    changeLanguage(other);
  };

  return (
    <a href={publicPath('LANDING', other)} hrefLang={code} lang={code} className="landing-link" onClick={openInOtherLanguage}>
      {LANGUAGE_NAMES[other]}
    </a>
  );
}

function LandingPage() {
  const { t, i18n } = useTranslation();
  const language = i18n.language === Language.MK ? Language.MK : Language.EN;
  const { budget, currency, expenses, totals } = useMemo(() => getSampleMonth(language), [language]);
  const [chosenCurrency, setChosenCurrency] = useState<Currency | null>(null);
  const shownCurrency = chosenCurrency ?? currency;

  const pageRef = useRef<HTMLDivElement>(null);
  const passedCount = usePassedCount(pageRef);
  const isNextMonth = passedCount > expenses.length;
  const spent = expenses.slice(0, passedCount).reduce((sum, { cost }) => sum + cost, 0);
  const spentInAll = expenses.reduce((sum, { cost }) => sum + cost, 0);

  const highestCost = Math.max(...expenses.map(({ cost }) => cost));
  const highestTotal = totals[0].cost;
  const foodSpent = totals.find(({ category }) => category === 'FOOD')?.cost ?? 0;
  const money = (amount: number) => formatRoundedAmount(amount, currency);

  const noteFor = (note: SampleNote) => (
    <>
      <p>{t(`LANDING_NOTE_${note}`)}</p>
      {note === 'GROUP' && (
        <>
          <p>{t('LANDING_NOTE_CURRENCY')}</p>
          <CurrencyChoice value={shownCurrency} onChange={setChosenCurrency} />
        </>
      )}
    </>
  );

  return (
    <div id="landing-page" ref={pageRef}>
      <Balance
        left={isNextMonth ? budget : budget - spent}
        budget={budget}
        homeCurrency={currency}
        shownCurrency={shownCurrency}
        started={passedCount > 0}
        isFull={passedCount === 0 || isNextMonth}
      />

      <div className="landing-top">
        <span className="landing-wordmark">{t('APP_TITLE')}</span>
        <LanguageChange />
        <RouterLink to="/login" className="landing-link">{t('SIGN_IN')}</RouterLink>
      </div>

      <section className="landing-hero">
        <h1>{t('LANDING_TITLE')}</h1>
        <p className="landing-lead">{t('LANDING_LEAD')}</p>
        <SignUpActions />
        <p className="landing-cue">{t('LANDING_SCROLL_CUE', { amount: money(budget) })}</p>
      </section>

      <section className="landing-month" aria-labelledby="landing-month-title">
        <h2 id="landing-month-title" className="landing-hidden-title">{t('LANDING_MONTH_TITLE')}</h2>
        <ol role="list" className="landing-ledger">
          {expenses.map(({ id, day, item, amount, currency: paidIn, cost, note }, index) => (
            <LedgerLine
              key={id}
              margin={expenses[index - 1]?.day === day ? null : day}
              label={t(`LANDING_ITEM_${item}`)}
              amount={MINUS + formatExactAmount(amount, paidIn)}
              share={cost / highestCost}
              isStep
            >
              {note && noteFor(note)}
            </LedgerLine>
          ))}
        </ol>
      </section>

      <section className="landing-totals">
        <h2>{t('LANDING_TOTALS_TITLE', { amount: money(budget - spentInAll) })}</h2>
        <ul role="list" className="landing-ledger">
          {totals.map(({ category, count, cost }) => (
            <LedgerLine
              key={category}
              margin={`${count}×`}
              label={t(`LANDING_CATEGORY_${category}`)}
              amount={money(cost)}
              share={cost / highestTotal}
            >
              {category === 'COFFEE' && <p>{t('LANDING_NOTE_COFFEE')}</p>}
            </LedgerLine>
          ))}
        </ul>
        <p className="landing-lead">{t('LANDING_TOTALS_TEXT')}</p>
      </section>

      <Chatbot foodSpent={money(foodSpent)} />

      <section className="landing-facts">
        <h2>{t('LANDING_FACTS_TITLE')}</h2>
        {FACTS.map((fact) => (
          <div key={fact} className="landing-fact">
            <h3>{t(`LANDING_FACT_${fact}`)}</h3>
            <p>{t(`LANDING_FACT_${fact}_TEXT`)}</p>
          </div>
        ))}
      </section>

      <section className="landing-next" data-scroll-step>
        <h2>{t('LANDING_NEXT_TITLE')}</h2>
        <SignUpActions />
        <div className="landing-bottom">
          <OtherLanguageLink />
          {ENV.LEGAL_COMPLIANCE_ENABLED && (
            <>
              <RouterLink to="/privacy-policy" className="landing-link">{t('PRIVACY_POLICY')}</RouterLink>
              <RouterLink to="/terms-of-service" className="landing-link">{t('TERMS_OF_SERVICE')}</RouterLink>
            </>
          )}
          <a href={SOURCE_CODE_URL} className="landing-link">GitHub</a>
          <CreatorCredit />
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
