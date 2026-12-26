import { Currency } from '../../enums/Currency';
import { Language } from '../../enums/Language';

type SampleCategory = 'HOME' | 'FOOD' | 'COFFEE' | 'TRAVEL' | 'GOING_OUT' | 'SHOPPING' | 'HEALTH';
export type SampleNote = 'RECURRING' | 'USUAL' | 'GROUP' | 'WANT' | 'ALERT' | 'CHAT';

interface Purchase {
  day: number;
  item: string;
  category: SampleCategory;
  amount: Record<Language, number>;
  currency?: Record<Language, Currency>;
  note?: SampleNote;
}

export interface SampleExpense {
  id: string;
  day: number;
  item: string;
  category: SampleCategory;
  amount: number;
  currency: Currency;
  cost: number;
  note?: SampleNote;
}

export interface SampleCategoryTotal {
  category: SampleCategory;
  count: number;
  cost: number;
}

export interface SampleMonth {
  budget: number;
  currency: Currency;
  expenses: SampleExpense[];
  totals: SampleCategoryTotal[];
}

const BUDGET: Record<Language, number> = { EN: 1200, MK: 45000 };
const HOME_CURRENCY: Record<Language, Currency> = { EN: Currency.EUR, MK: Currency.MKD };

const UNITS_PER_EURO: Record<Currency, number> = {
  [Currency.EUR]: 1,
  [Currency.MKD]: 61.5,
  [Currency.USD]: 1.17,
  [Currency.GBP]: 0.87,
  [Currency.CHF]: 0.92,
  [Currency.AUD]: 1.7,
  [Currency.HUF]: 390,
  [Currency.RSD]: 117.2,
};

export const SAMPLE_CURRENCIES = Object.keys(UNITS_PER_EURO) as Currency[];

const coffee = (day: number, note?: SampleNote): Purchase => ({
  day,
  item: 'COFFEE',
  category: 'COFFEE',
  amount: { EN: 2.6, MK: 90 },
  note,
});

const PURCHASES: Purchase[] = [
  { day: 1, item: 'RENT', category: 'HOME', amount: { EN: 450, MK: 14000 }, note: 'RECURRING' },
  coffee(1, 'USUAL'),
  { day: 2, item: 'GROCERIES', category: 'FOOD', amount: { EN: 61.2, MK: 2340 } },
  coffee(3),
  coffee(4),
  { day: 4, item: 'PHONE', category: 'HOME', amount: { EN: 14.9, MK: 799 } },
  { day: 5, item: 'LUNCH', category: 'FOOD', amount: { EN: 9.8, MK: 380 } },
  coffee(6),
  { day: 7, item: 'TICKET', category: 'TRAVEL', amount: { EN: 39, MK: 1200 } },
  {
    day: 7,
    item: 'DINNER',
    category: 'GOING_OUT',
    amount: { EN: 7800, MK: 22 },
    currency: { EN: Currency.HUF, MK: Currency.EUR },
    note: 'GROUP',
  },
  coffee(9),
  { day: 10, item: 'GROCERIES', category: 'FOOD', amount: { EN: 52.4, MK: 1980 } },
  coffee(11),
  { day: 12, item: 'CINEMA', category: 'GOING_OUT', amount: { EN: 21, MK: 350 } },
  coffee(13),
  { day: 14, item: 'ELECTRICITY', category: 'HOME', amount: { EN: 78.4, MK: 2890 } },
  coffee(15),
  { day: 16, item: 'HEADPHONES', category: 'SHOPPING', amount: { EN: 119, MK: 5490 }, note: 'WANT' },
  coffee(17),
  { day: 18, item: 'GROCERIES', category: 'FOOD', amount: { EN: 44.9, MK: 2150 } },
  coffee(19),
  { day: 20, item: 'PRESENT', category: 'SHOPPING', amount: { EN: 45, MK: 2300 }, note: 'ALERT' },
  coffee(21),
  { day: 22, item: 'FUEL', category: 'TRAVEL', amount: { EN: 58, MK: 3000 } },
  coffee(23),
  coffee(25),
  { day: 26, item: 'GROCERIES', category: 'FOOD', amount: { EN: 54.3, MK: 1560 } },
  { day: 27, item: 'DENTIST', category: 'HEALTH', amount: { EN: 60, MK: 2500 }, note: 'CHAT' },
  coffee(28),
  coffee(29),
  { day: 30, item: 'LUNCH', category: 'FOOD', amount: { EN: 12.4, MK: 420 } },
];

/** Converts between currencies with fixed rates that are only good enough for the example month. */
export const convertSample = (amount: number, from: Currency, to: Currency): number =>
  (amount / UNITS_PER_EURO[from]) * UNITS_PER_EURO[to];

function totalsByCategory(expenses: SampleExpense[]): SampleCategoryTotal[] {
  const totals = new Map<SampleCategory, SampleCategoryTotal>();
  expenses.forEach(({ category, cost }) => {
    const total = totals.get(category) ?? { category, count: 0, cost: 0 };
    totals.set(category, { category, count: total.count + 1, cost: total.cost + cost });
  });
  return [...totals.values()].sort((a, b) => b.cost - a.cost);
}

/** The example month in the money and prices that suit the language. */
export function getSampleMonth(language: Language): SampleMonth {
  const homeCurrency = HOME_CURRENCY[language];
  const expenses = PURCHASES.map((purchase, index): SampleExpense => {
    const amount = purchase.amount[language];
    const currency = purchase.currency?.[language] ?? homeCurrency;
    return {
      id: `${purchase.day}-${index}`,
      day: purchase.day,
      item: purchase.item,
      category: purchase.category,
      amount,
      currency,
      cost: convertSample(amount, currency, homeCurrency),
      note: purchase.note,
    };
  });

  return { budget: BUDGET[language], currency: homeCurrency, expenses, totals: totalsByCategory(expenses) };
}
