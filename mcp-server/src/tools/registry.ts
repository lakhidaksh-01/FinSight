import { z, type ZodRawShape } from "zod";
import { executeWithSession } from "../backend/finsightClient.js";

export interface ToolContext {
  sessionId: string;
}

export interface ToolDefinition<TShape extends ZodRawShape = ZodRawShape> {
  name: string;
  description: string;
  inputSchema: TShape;
  handler: (args: z.infer<z.ZodObject<TShape>>, ctx: ToolContext) => Promise<unknown>;
}

/** Build a URL query string from a plain object, skipping undefined / empty values. */
function qs(params: Record<string, string | number | boolean | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") {
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  }
  return parts.length ? `?${parts.join("&")}` : "";
}

function defineTool<TShape extends ZodRawShape>(
  def: ToolDefinition<TShape>
): ToolDefinition<ZodRawShape> {
  return def as unknown as ToolDefinition<ZodRawShape>;
}

// ---------------------------------------------------------------------------
// Reusable Zod schema fragments
// ---------------------------------------------------------------------------

const dateParam = z.string().optional().describe("ISO 8601 date, e.g. 2026-01-01");
const pageParam = z.number().int().min(1).optional().describe("Page number (default 1)");
const limitParam = z
  .number()
  .int()
  .min(1)
  .max(100)
  .optional()
  .describe("Items per page, 1-100 (default 20)");
const searchParam = z
  .string()
  .max(100)
  .optional()
  .describe("Free-text search (max 100 chars)");
const tzParam = z.string().optional().describe("IANA timezone, e.g. Asia/Kolkata");
const categoryParam = z
  .string()
  .max(100)
  .optional()
  .describe("Filter by exact category");
const sortParam = z
  .enum(["newest", "oldest", "highest", "lowest"])
  .optional()
  .describe("Sort order (default: newest)");
const objectIdParam = z.string().min(1).describe("MongoDB ObjectId of the record");

// ---------------------------------------------------------------------------
// 14 Read-Only Tools (shared by MCP transport & Chatbot)
// ---------------------------------------------------------------------------

export const TOOLS: ToolDefinition[] = [
  // Profile
  defineTool({
    name: "get_profile",
    description:
      "Return the authenticated user's profile (name, email, currency, preferences).",
    inputSchema: {},
    handler: async (_args, ctx) => executeWithSession(ctx.sessionId, "/api/profile"),
  }),

  // Expenses
  defineTool({
    name: "list_expenses",
    description:
      "List the user's expense records. Supports filtering by category, date range, and free-text search, plus sorting and pagination. Returns items, pagination metadata, and a summary (totals, averages, category breakdown, thisMonth).",
    inputSchema: {
      category: categoryParam,
      startDate: dateParam,
      endDate: dateParam,
      timeZone: tzParam,
      search: searchParam,
      page: pageParam,
      limit: limitParam,
      sort: sortParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/expenses${qs({
          category: args.category,
          startDate: args.startDate,
          endDate: args.endDate,
          timeZone: args.timeZone,
          search: args.search,
          page: args.page,
          limit: args.limit,
          sort: args.sort,
        })}`
      ),
  }),

  defineTool({
    name: "get_expense",
    description: "Get a single expense record by its MongoDB ObjectId.",
    inputSchema: { id: objectIdParam },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/expenses/${encodeURIComponent(args.id)}`
      ),
  }),

  // Income
  defineTool({
    name: "list_income",
    description:
      "List the user's income records. Supports filtering by category, date range, free-text search, sorting, and pagination.",
    inputSchema: {
      category: categoryParam,
      startDate: dateParam,
      endDate: dateParam,
      timeZone: tzParam,
      search: searchParam,
      page: pageParam,
      limit: limitParam,
      sort: sortParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/income${qs({
          category: args.category,
          startDate: args.startDate,
          endDate: args.endDate,
          timeZone: args.timeZone,
          search: args.search,
          page: args.page,
          limit: args.limit,
          sort: args.sort,
        })}`
      ),
  }),

  defineTool({
    name: "get_income",
    description: "Get a single income record by its MongoDB ObjectId.",
    inputSchema: { id: objectIdParam },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/income/${encodeURIComponent(args.id)}`
      ),
  }),

  // Budgets
  defineTool({
    name: "list_budgets",
    description:
      "List the user's budget records. Optionally filter by month (1-12) and/or year (>= 2000). Supports search and pagination.",
    inputSchema: {
      month: z.number().int().min(1).max(12).optional().describe("Calendar month, 1-12"),
      year: z.number().int().min(2000).optional().describe("Calendar year, e.g. 2026"),
      search: searchParam,
      page: pageParam,
      limit: limitParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/budgets${qs({
          month: args.month,
          year: args.year,
          search: args.search,
          page: args.page,
          limit: args.limit,
        })}`
      ),
  }),

  defineTool({
    name: "get_budget",
    description: "Get a single budget record by its MongoDB ObjectId.",
    inputSchema: { id: objectIdParam },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/budgets/${encodeURIComponent(args.id)}`
      ),
  }),

  // Goals
  defineTool({
    name: "list_goals",
    description:
      "List the user's savings goals. Supports free-text search and pagination.",
    inputSchema: {
      search: searchParam,
      page: pageParam,
      limit: limitParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/goals${qs({
          search: args.search,
          page: args.page,
          limit: args.limit,
        })}`
      ),
  }),

  defineTool({
    name: "get_goal",
    description: "Get a single savings goal by its MongoDB ObjectId.",
    inputSchema: { id: objectIdParam },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/goals/${encodeURIComponent(args.id)}`
      ),
  }),

  // Analytics
  defineTool({
    name: "get_analytics_dashboard",
    description:
      "Return high-level financial totals: totalIncome, totalExpenses, savings, and savingsRate (%). Optionally filter by date range.",
    inputSchema: {
      startDate: dateParam,
      endDate: dateParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/analytics/dashboard${qs({
          startDate: args.startDate,
          endDate: args.endDate,
        })}`
      ),
  }),

  defineTool({
    name: "get_analytics_spending",
    description:
      "Return total expenses broken down by category (categoryTotals map). Optionally filter by date range.",
    inputSchema: {
      startDate: dateParam,
      endDate: dateParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/analytics/spending${qs({
          startDate: args.startDate,
          endDate: args.endDate,
        })}`
      ),
  }),

  defineTool({
    name: "get_analytics_savings",
    description:
      "Return savings summary: income, expenses, savings, and savingsRate (%). Optionally filter by date range.",
    inputSchema: {
      startDate: dateParam,
      endDate: dateParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/analytics/savings${qs({
          startDate: args.startDate,
          endDate: args.endDate,
        })}`
      ),
  }),

  // Predictions
  defineTool({
    name: "list_predictions",
    description:
      "List stored ML forecast records for the user. Optionally filter by predictionType and paginate. Sorted newest first.",
    inputSchema: {
      predictionType: z
        .enum(["expense_forecast", "monthly_savings", "category_spending"])
        .optional()
        .describe("Filter by prediction type"),
      page: pageParam,
      limit: limitParam,
    },
    handler: async (args, ctx) =>
      executeWithSession(
        ctx.sessionId,
        `/api/predictions${qs({
          predictionType: args.predictionType,
          page: args.page,
          limit: args.limit,
        })}`
      ),
  }),

  defineTool({
    name: "get_latest_prediction",
    description:
      "Return the most recently generated ML spending forecast for the user, including forecast values, trend, anomaly detection results, and model evaluation metrics.",
    inputSchema: {},
    handler: async (_args, ctx) =>
      executeWithSession(ctx.sessionId, "/api/predictions/latest"),
  }),
];

const TOOL_MAP = new Map<string, ToolDefinition>(
  TOOLS.map((tool) => [tool.name, tool])
);

export function getToolByName(name: string): ToolDefinition | undefined {
  return TOOL_MAP.get(name);
}

/**
 * Validate input arguments against the tool's Zod schema and execute its handler.
 */
export async function executeTool(
  name: string,
  rawArgs: unknown,
  ctx: ToolContext
): Promise<unknown> {
  const tool = TOOL_MAP.get(name);
  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }

  const parsed = z.object(tool.inputSchema).parse(rawArgs ?? {});
  return tool.handler(parsed, ctx);
}
