import { z } from "zod/v4";
import type { Challenge, ChallengeDetails } from "../api/types.js";
import { categoryNames } from "./categories.js";
import { defineTool } from "./definition.js";
import {
  CREATE,
  DELETE,
  deletedReply,
  deletedSchema,
  idSchema,
  localTodayInput,
  READ,
  requireChanges,
  SINCE_2_1_0,
  todayUtc,
  UPDATE,
} from "./shared.js";

const MIN_LIMIT = 1;
const MAX_LIMIT = 999;

const challengePeriodSchema = z.enum(["WEEKLY", "MONTHLY"]);

const periodCountSchema = z.object({
  periodStart: z.string(),
  periodEnd: z.string(),
  count: z.number().int(),
  limit: z.number().int().nullable(),
  left: z.number().int().nullable(),
  status: z.enum(["OK", "REACHED", "OVER"]).nullable(),
});

const challengeSchema = z.object({
  id: z.number().int(),
  categoryId: z.number().int(),
  categoryName: z.string().nullable(),
  period: challengePeriodSchema,
  reminders: z.boolean(),
  current: periodCountSchema.extend({ daysLeft: z.number().int().describe("Days left in the period, today included.") }),
});

const challengeResultSchema = z.object({ challenge: challengeSchema });

const challengeIdSchema = idSchema("Challenge ID from list_challenges.");

function limitSchema(description: string) {
  return z.number().int().min(MIN_LIMIT).max(MAX_LIMIT).describe(description);
}

export const listChallenges = defineTool({
  name: "list_challenges",
  title: "List challenges",
  description:
    "Lists the user's challenges. A challenge sets how many expenses, not how much money, one category may get per calendar week or month. " +
    "Each comes with the current period's count, limit, how many are left and a status: OK, REACHED when none are left, or OVER.",
  inputSchema: z.object({ today: localTodayInput.optional() }),
  outputSchema: z.object({ challenges: z.array(challengeSchema) }),
  annotations: READ,
  covers: ["GET /api/v1/challenges", "GET /api/v1/categories"],
  since: SINCE_2_1_0,
  async handler({ today }, api) {
    const [challenges, nameOf] = await Promise.all([api.get<Challenge[]>("/challenges", { today }), categoryNames(api)]);
    return {
      data: { challenges: challenges.map((challenge) => ({ ...challenge, categoryName: nameOf(challenge.categoryId) })) },
    };
  },
});

export const getChallenge = defineTool({
  name: "get_challenge",
  title: "Get challenge",
  description:
    "Returns one challenge with its counts for up to 12 periods, newest first, and its results: how many periods have finished since it started and " +
    "in how many the user stayed within the limit. Periods before startedOn have a count but no limit, left or status.",
  inputSchema: z.object({ id: challengeIdSchema, today: localTodayInput.optional() }),
  outputSchema: z.object({
    challenge: challengeSchema,
    startedOn: z.string(),
    history: z.array(periodCountSchema),
    results: z.object({ finished: z.number().int(), kept: z.number().int() }),
  }),
  annotations: READ,
  covers: ["GET /api/v1/challenges/:id", "GET /api/v1/categories"],
  since: SINCE_2_1_0,
  async handler({ id, today }, api) {
    const [details, nameOf] = await Promise.all([
      api.get<ChallengeDetails>(`/challenges/${id}`, { today }),
      categoryNames(api),
    ]);
    const { startedOn, history, results, ...challenge } = details;
    return {
      data: { challenge: { ...challenge, categoryName: nameOf(challenge.categoryId) }, startedOn, history, results },
    };
  },
});

export const createChallenge = defineTool({
  name: "create_challenge",
  title: "Create challenge",
  description:
    "Creates a challenge: at most this many expenses in one expense category per calendar week or month. It starts with the current period, " +
    "whose expenses already count, and repeats. A category can have one challenge per week and one per month. The category and period cannot be changed later.",
  inputSchema: z.object({
    categoryId: idSchema("Expense category ID from list_categories."),
    period: challengePeriodSchema.describe("Calendar week (Monday to Sunday) or month."),
    limit: limitSchema(`Most expenses per period, from ${MIN_LIMIT} to ${MAX_LIMIT}.`),
    reminders: z.boolean().optional().describe("Whether the Monexa app shows a message when an expense counts; default true."),
    today: localTodayInput.optional(),
  }),
  outputSchema: challengeResultSchema,
  annotations: CREATE,
  covers: ["POST /api/v1/challenges", "GET /api/v1/categories"],
  since: SINCE_2_1_0,
  async handler(input, api) {
    const nameOf = await categoryNames(api);
    const challenge = await api.post<Challenge>("/challenges", { ...input, today: input.today ?? todayUtc() });
    return { data: { challenge: { ...challenge, categoryName: nameOf(challenge.categoryId) } } };
  },
});

export const updateChallenge = defineTool({
  name: "update_challenge",
  title: "Update challenge",
  description:
    "Changes a challenge's limit, its reminders, or both. A new limit applies from the current period on; earlier periods keep theirs. " +
    "The category and period are fixed.",
  inputSchema: requireChanges(
    z.object({
      id: challengeIdSchema,
      limit: limitSchema(`New limit per period, from ${MIN_LIMIT} to ${MAX_LIMIT}.`).optional(),
      reminders: z.boolean().optional().describe("Whether the Monexa app shows a message when an expense counts."),
      today: localTodayInput.optional(),
    }),
  ),
  outputSchema: challengeResultSchema,
  annotations: UPDATE,
  covers: ["PATCH /api/v1/challenges/:id", "GET /api/v1/categories"],
  since: SINCE_2_1_0,
  async handler({ id, ...changes }, api) {
    const nameOf = await categoryNames(api);
    const challenge = await api.patch<Challenge>(`/challenges/${id}`, { ...changes, today: changes.today ?? todayUtc() });
    return { data: { challenge: { ...challenge, categoryName: nameOf(challenge.categoryId) } } };
  },
});

export const deleteChallenge = defineTool({
  name: "delete_challenge",
  title: "Delete challenge",
  description: "Permanently deletes a challenge and its results; it cannot be restored. The records it counted are kept.",
  inputSchema: z.object({ id: challengeIdSchema }),
  outputSchema: deletedSchema,
  annotations: DELETE,
  covers: ["DELETE /api/v1/challenges/:id"],
  since: SINCE_2_1_0,
  async handler({ id }, api) {
    await api.delete(`/challenges/${id}`);
    return deletedReply(id);
  },
});
