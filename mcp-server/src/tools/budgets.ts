import { z } from "zod/v4";
import type { Budget, BudgetDetails, BudgetSuggestion } from "../api/types.js";
import { categoryNames } from "./categories.js";
import { defineTool } from "./definition.js";
import { displayCurrency } from "./settings.js";
import {
  amountSchema,
  calendarDayInput,
  CREATE,
  currencySchema,
  DELETE,
  deletedReply,
  deletedSchema,
  idSchema,
  localTodayInput,
  MIN_AMOUNT,
  READ,
  requireChanges,
  SINCE_2_1_0,
  todayUtc,
  UPDATE,
} from "./shared.js";

const MAX_NAME_LENGTH = 60;
const ONE_SCOPE_MESSAGE = "Pass either allCategories: true or categoryIds, not both.";

const budgetPeriodSchema = z.enum(["WEEKLY", "MONTHLY", "YEARLY"]);

const categoryReferenceSchema = z.object({ categoryId: z.number().int(), categoryName: z.string().nullable() });

const periodTotalsSchema = z.object({
  periodStart: z.string(),
  periodEnd: z.string(),
  limit: z.number(),
  spent: z.number(),
  left: z.number(),
  percentLeft: z.number().int(),
  status: z.enum(["OK", "LOW", "OVER"]),
});

const budgetSchema = z.object({
  id: z.number().int(),
  name: z.string().nullable(),
  allCategories: z.boolean(),
  categories: z.array(categoryReferenceSchema),
  period: budgetPeriodSchema,
  currency: currencySchema,
  current: periodTotalsSchema.extend({
    daysLeft: z.number().int().describe("Days left in the period, today included."),
    spentToday: z.number(),
    dailyAllowance: z
      .number()
      .nullable()
      .describe("How much can be spent per day to stay within the budget; null on the last day or when nothing is left."),
    allowanceFromTomorrow: z.boolean().describe("true when dailyAllowance counts from tomorrow because today's share is already spent."),
  }),
});

const budgetResultSchema = z.object({ budget: budgetSchema });

const budgetIdSchema = idSchema("Budget ID from list_budgets.");

const categoryIdsSchema = z.array(z.number().int().positive()).min(1);

const scopeInput = {
  allCategories: z.boolean().optional().describe("true covers every expense category, including ones added later."),
  categoryIds: categoryIdsSchema.optional().describe("Cover only these expense categories (IDs from list_categories)."),
};

const periodInput = budgetPeriodSchema.describe("Calendar week (Monday to Sunday), month or year.");

export const listBudgets = defineTool({
  name: "list_budgets",
  title: "List budgets",
  description:
    "Lists the user's budgets with their categories, period and currency, and where each stands in the current period: " +
    "limit, spent, left, days left and how much can still be spent per day. " +
    "Amounts are in each budget's own currency. Status is OVER when more than the limit is spent and LOW when little is left for the days that remain.",
  inputSchema: z.object({ today: localTodayInput.optional() }),
  outputSchema: z.object({ budgets: z.array(budgetSchema) }),
  annotations: READ,
  covers: ["GET /api/v1/budgets", "GET /api/v1/categories"],
  since: SINCE_2_1_0,
  async handler({ today }, api) {
    const [budgets, nameOf] = await Promise.all([api.get<Budget[]>("/budgets", { today }), categoryNames(api)]);
    return { data: { budgets: budgets.map((budget) => withCategoryNames(budget, nameOf)) } };
  },
});

export const getBudget = defineTool({
  name: "get_budget",
  title: "Get budget",
  description:
    "Returns one budget with its history, newest period first (up to 12 weeks or months, or 5 years), and the details of one period: " +
    "spending per day (per month for a yearly budget) and per category. The details cover the current period unless periodStart names another one from the history.",
  inputSchema: z.object({
    id: budgetIdSchema,
    periodStart: calendarDayInput("First day of a period from this budget's history; defaults to the current period.").optional(),
    today: localTodayInput.optional(),
  }),
  outputSchema: z.object({
    budget: budgetSchema,
    selectedPeriod: periodTotalsSchema.extend({
      series: z.array(z.object({ date: z.string(), spent: z.number() })),
      categories: z.array(categoryReferenceSchema.extend({ spent: z.number() })),
    }),
    history: z.array(periodTotalsSchema),
  }),
  annotations: READ,
  covers: ["GET /api/v1/budgets/:id", "GET /api/v1/categories"],
  since: SINCE_2_1_0,
  async handler({ id, ...query }, api) {
    const [budget, nameOf] = await Promise.all([api.get<BudgetDetails>(`/budgets/${id}`, query), categoryNames(api)]);
    const { selected, history } = budget;
    const selectedPeriod = {
      ...selected,
      categories: selected.categories.map((category) => ({ ...category, categoryName: nameOf(category.categoryId) })),
    };
    return { data: { budget: withCategoryNames(budget, nameOf), selectedPeriod, history } };
  },
});

export const suggestBudgetAmount = defineTool({
  name: "suggest_budget_amount",
  title: "Suggest budget amount",
  description:
    "Averages what the user spent in up to three full periods before the current one, as a starting point for a new budget's amount. " +
    "The average is null when there is no spending to go by. It creates nothing; create the budget with create_budget.",
  inputSchema: z
    .object({
      period: periodInput,
      ...scopeInput,
      currency: currencySchema.optional().describe("Currency of the amounts; defaults to the user's display currency."),
      today: localTodayInput.optional(),
    })
    .refine(hasOneScope, ONE_SCOPE_MESSAGE),
  outputSchema: z.object({
    currency: currencySchema,
    average: z.number().nullable(),
    periods: z.array(z.object({ periodStart: z.string(), spent: z.number() })),
  }),
  annotations: READ,
  covers: ["GET /api/v1/budgets/suggestion", "GET /api/v1/settings"],
  since: SINCE_2_1_0,
  async handler(input, api) {
    const currency = input.currency ?? (await displayCurrency(api));
    const suggestion = await api.get<BudgetSuggestion>("/budgets/suggestion", { ...input, currency });
    return { data: { currency, ...suggestion } };
  },
});

export const createBudget = defineTool({
  name: "create_budget",
  title: "Create budget",
  description:
    "Creates a budget: the most the user wants to spend per calendar week, month or year, on every expense category or on chosen ones. " +
    "It starts with the current period and repeats. The period and currency cannot be changed later. " +
    "Monexa refuses a second budget for the same categories and period.",
  inputSchema: z
    .object({
      amount: amountSchema(`Limit per period, at least ${MIN_AMOUNT}.`),
      period: periodInput,
      ...scopeInput,
      currency: currencySchema.optional().describe("Currency of the budget; defaults to the user's display currency."),
      name: z.string().max(MAX_NAME_LENGTH).optional().describe("Optional name, e.g. Eating out."),
      today: localTodayInput.optional(),
    })
    .refine(hasOneScope, ONE_SCOPE_MESSAGE),
  outputSchema: budgetResultSchema,
  annotations: CREATE,
  covers: ["POST /api/v1/budgets", "GET /api/v1/categories", "GET /api/v1/settings"],
  since: SINCE_2_1_0,
  async handler(input, api) {
    const [nameOf, currency] = await Promise.all([categoryNames(api), input.currency ?? displayCurrency(api)]);
    const budget = await api.post<Budget>("/budgets", { ...input, currency, today: input.today ?? todayUtc() });
    return { data: { budget: withCategoryNames(budget, nameOf) } };
  },
});

export const updateBudget = defineTool({
  name: "update_budget",
  title: "Update budget",
  description:
    "Changes a budget's amount, name or categories; only the fields you pass change. A new amount applies from the current period on and " +
    "earlier periods keep theirs, while new categories replace the old ones and change the whole history. The period and currency are fixed.",
  inputSchema: requireChanges(
    z.object({
      id: budgetIdSchema,
      amount: amountSchema(`New limit per period, at least ${MIN_AMOUNT}.`).optional(),
      name: z.string().max(MAX_NAME_LENGTH).optional().describe("New name; an empty string removes it."),
      ...scopeInput,
      today: localTodayInput.optional(),
    }),
  ).refine((input) => !(input.allCategories && input.categoryIds), ONE_SCOPE_MESSAGE),
  outputSchema: budgetResultSchema,
  annotations: UPDATE,
  covers: ["PATCH /api/v1/budgets/:id", "GET /api/v1/categories"],
  since: SINCE_2_1_0,
  async handler({ id, ...changes }, api) {
    const nameOf = await categoryNames(api);
    const budget = await api.patch<Budget>(`/budgets/${id}`, { ...changes, today: changes.today ?? todayUtc() });
    return { data: { budget: withCategoryNames(budget, nameOf) } };
  },
});

export const deleteBudget = defineTool({
  name: "delete_budget",
  title: "Delete budget",
  description: "Permanently deletes a budget and its history of limits; it cannot be restored. The records it counted are kept.",
  inputSchema: z.object({ id: budgetIdSchema }),
  outputSchema: deletedSchema,
  annotations: DELETE,
  covers: ["DELETE /api/v1/budgets/:id"],
  since: SINCE_2_1_0,
  async handler({ id }, api) {
    await api.delete(`/budgets/${id}`);
    return deletedReply(id);
  },
});

function hasOneScope(input: { allCategories?: boolean; categoryIds?: number[] }): boolean {
  return Boolean(input.allCategories) !== Boolean(input.categoryIds);
}

function withCategoryNames(budget: Budget, nameOf: (categoryId: number) => string | null) {
  const { categoryIds, ...rest } = budget;
  return { ...rest, categories: categoryIds.map((categoryId) => ({ categoryId, categoryName: nameOf(categoryId) })) };
}
