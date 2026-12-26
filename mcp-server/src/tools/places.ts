import { z } from "zod/v4";
import type { PlaceStatistics } from "../api/types.js";
import { defineTool } from "./definition.js";
import {
  currencySchema,
  currentMonthRangeUtc,
  idSchema,
  paymentMethodIdsSchema,
  rangeEndInput,
  rangeStartInput,
  READ,
  searchSchema,
  SINCE_2_1_0,
} from "./shared.js";

const totalSchema = z.object({ recordCount: z.number().int(), totalAmount: z.number() });

export const getPlaceSummary = defineTool({
  name: "get_place_summary",
  title: "Get place summary",
  description:
    "Totals a period's expenses by place, such as shops and restaurants, the largest total first, with the number of records at each. " +
    "Places are text the user typed, and expenses without one are counted in withoutPlace. " +
    "With categoryId it totals the records of that category instead, income included. " +
    "All amounts are converted to the user's display currency at the exchange rate of each record's date. " +
    "Without startDate and endDate it covers the current calendar month in UTC: pass the user's local dates (YYYY-MM-DD) when you know them.",
  inputSchema: z.object({
    startDate: rangeStartInput("Start of the period, inclusive (00:00:00 UTC for a date-only value).").optional(),
    endDate: rangeEndInput("End of the period, inclusive (23:59:59 UTC for a date-only value).").optional(),
    categoryId: idSchema("Only total records in this category (ID from list_categories).").optional(),
    paymentMethodIds: paymentMethodIdsSchema.optional(),
    search: searchSchema.optional(),
  }),
  outputSchema: z.object({
    period: z.object({ startDate: z.string().nullable(), endDate: z.string().nullable() }),
    currency: currencySchema,
    totalAmount: z.number(),
    places: z.array(totalSchema.extend({ place: z.string() })),
    withoutPlace: totalSchema,
  }),
  annotations: READ,
  covers: ["GET /api/v1/places/statistics"],
  since: SINCE_2_1_0,
  async handler({ startDate, endDate, ...filters }, api) {
    const period =
      startDate || endDate ? { startDate: startDate ?? null, endDate: endDate ?? null } : currentMonthRangeUtc();
    const statistics = await api.get<PlaceStatistics>("/places/statistics", {
      ...filters,
      startDate: period.startDate ?? undefined,
      endDate: period.endDate ?? undefined,
    });
    return { data: { period, ...statistics } };
  },
});
