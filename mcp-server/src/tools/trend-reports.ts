import { z } from "zod/v4";
import type { TrendReport, TrendReportMonthlyData, TrendReportMonthlyDetails } from "../api/types.js";
import { categorySchema, colorSchema, resettableColorSchema } from "./categories.js";
import { defineTool } from "./definition.js";
import {
  categoryTypeSchema,
  CREATE,
  currencySchema,
  DELETE,
  deletedReply,
  deletedSchema,
  idSchema,
  READ,
  requireChanges,
  SINCE_2_0_0,
  SINCE_2_1_0,
  ToolError,
  UPDATE,
} from "./shared.js";

const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const NO_CATEGORIES_LEFT_MESSAGE =
  "All categories of this trend report were deleted. Pass categoryIds with the categories it should cover, then try again.";

const trendReportSchema = z.object({
  id: z.number().int(),
  title: z.string().nullable(),
  description: z.string().nullable(),
  color: z.string().nullable(),
  categories: z.array(categorySchema),
  createdAt: z.string(),
  updatedAt: z.string().nullable(),
});

const trendReportResultSchema = z.object({ trendReport: trendReportSchema });

const trendReportIdSchema = idSchema("Trend report ID from list_trend_reports.");

const categoryIdsSchema = z.array(z.number().int().positive()).min(1);

const monthlyDetailItemSchema = z.object({
  label: z.string(),
  categoryId: z.number().int(),
  categoryName: z.string(),
  amount: z.number(),
  isUngrouped: z.boolean(),
});

export const listTrendReports = defineTool({
  name: "list_trend_reports",
  title: "List trend reports",
  description:
    "Lists the user's trend reports. A trend report tracks a chosen set of categories month by month; " +
    "use get_trend_report_data with a report ID to read its numbers.",
  inputSchema: z.object({}),
  outputSchema: z.object({ trendReports: z.array(trendReportSchema) }),
  annotations: READ,
  covers: ["GET /api/v1/trend-reports"],
  since: SINCE_2_0_0,
  async handler(_input, api) {
    return { data: { trendReports: await api.get<TrendReport[]>("/trend-reports") } };
  },
});

export const getTrendReportData = defineTool({
  name: "get_trend_report_data",
  title: "Get trend report data",
  description:
    "Returns a trend report's totals for each month (1-12) of a year in the user's display currency. " +
    "When the included categories mix income and expense, a month's amount is income minus expenses; otherwise it is the total of that type. " +
    "With includeDetails it also returns each month's amounts grouped by category and record description (label), largest first; " +
    "records without a description share one entry per category with isUngrouped true.",
  inputSchema: z.object({
    id: trendReportIdSchema,
    year: z
      .number()
      .int()
      .min(MIN_YEAR)
      .max(MAX_YEAR)
      .optional()
      .describe("Calendar year (UTC); defaults to the current year."),
    type: categoryTypeSchema.optional().describe("Only include the report's categories of this type."),
    includeDetails: z.boolean().default(false).describe("Also return the per-category breakdown of every month."),
  }),
  outputSchema: z.object({
    id: z.number().int(),
    year: z.number().int(),
    type: categoryTypeSchema.nullable(),
    currency: currencySchema,
    months: z.array(z.object({ month: z.number().int(), amount: z.number() })),
    details: z.array(z.object({ month: z.number().int(), items: z.array(monthlyDetailItemSchema) })).optional(),
  }),
  annotations: READ,
  covers: ["GET /api/v1/trend-reports/:id/monthly-data", "GET /api/v1/trend-reports/:id/monthly-details"],
  since: SINCE_2_0_0,
  async handler({ id, year = new Date().getUTCFullYear(), type, includeDetails }, api) {
    const query = { year, type };
    const [monthly, details] = await Promise.all([
      api.get<TrendReportMonthlyData>(`/trend-reports/${id}/monthly-data`, query),
      includeDetails ? api.get<TrendReportMonthlyDetails>(`/trend-reports/${id}/monthly-details`, query) : undefined,
    ]);
    return {
      data: {
        id,
        year: monthly.year,
        type: type ?? null,
        currency: monthly.currency,
        months: monthly.data,
        details: details?.data,
      },
    };
  },
});

export const createTrendReport = defineTool({
  name: "create_trend_report",
  title: "Create trend report",
  description:
    "Creates a trend report that tracks a set of income or expense categories month by month. It appears in the Monexa app under Insights, Trends; " +
    "read its numbers with get_trend_report_data. For a one-off question, get_spending_summary answers without creating anything.",
  inputSchema: z.object({
    categoryIds: categoryIdsSchema.describe("Categories the report covers (IDs from list_categories)."),
    title: z.string().optional().describe("Optional title, e.g. Household."),
    description: z.string().optional().describe("Optional description."),
    color: colorSchema.optional().describe("Chart color as a hex code, e.g. #1976d2; defaults to the color of one of its categories."),
  }),
  outputSchema: trendReportResultSchema,
  annotations: CREATE,
  covers: ["POST /api/v1/trend-reports"],
  since: SINCE_2_1_0,
  async handler(input, api) {
    return { data: { trendReport: await api.post<TrendReport>("/trend-reports", input) } };
  },
});

export const updateTrendReport = defineTool({
  name: "update_trend_report",
  title: "Update trend report",
  description:
    "Changes a trend report's title, description, color or categories; only the fields you pass change. " +
    "categoryIds replaces the whole set, so include the categories that should stay.",
  inputSchema: requireChanges(
    z.object({
      id: trendReportIdSchema,
      title: z.string().optional().describe("New title; an empty string removes it."),
      description: z.string().optional().describe("New description; an empty string removes it."),
      color: resettableColorSchema(
        "New chart color as a hex code, e.g. #1976d2; an empty string resets it to the color of one of its categories.",
      ).optional(),
      categoryIds: categoryIdsSchema.optional().describe("The full new set of categories (IDs from list_categories)."),
    }),
  ),
  outputSchema: trendReportResultSchema,
  annotations: UPDATE,
  covers: ["PATCH /api/v1/trend-reports/:id", "GET /api/v1/trend-reports/:id"],
  since: SINCE_2_1_0,
  async handler({ id, ...changes }, api) {
    const current = await api.get<TrendReport>(`/trend-reports/${id}`);
    const report = withChanges(current, changes);
    if (report.categoryIds.length === 0) {
      throw new ToolError(NO_CATEGORIES_LEFT_MESSAGE);
    }
    return { data: { trendReport: await api.patch<TrendReport>(`/trend-reports/${id}`, report) } };
  },
});

export const deleteTrendReport = defineTool({
  name: "delete_trend_report",
  title: "Delete trend report",
  description: "Deletes a trend report. Its categories and their records are kept.",
  inputSchema: z.object({ id: trendReportIdSchema }),
  outputSchema: deletedSchema,
  annotations: DELETE,
  covers: ["DELETE /api/v1/trend-reports/:id"],
  since: SINCE_2_1_0,
  async handler({ id }, api) {
    await api.delete(`/trend-reports/${id}`);
    return deletedReply(id);
  },
});

interface TrendReportChanges {
  title?: string;
  description?: string;
  color?: string;
  categoryIds?: number[];
}

/** The complete report to send, because the backend's PATCH clears every field that is missing. */
function withChanges(current: TrendReport, changes: TrendReportChanges) {
  return {
    title: changes.title ?? current.title,
    description: changes.description ?? current.description,
    color: changes.color ?? current.color,
    categoryIds: changes.categoryIds ?? current.categories.map((category) => category.id),
  };
}
