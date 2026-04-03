import { z } from "zod";
import { AppError } from "../lib/errors.js";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().max(120).optional(),
  role: z.enum(["VIEWER", "ANALYST", "ADMIN"]),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const updateUserSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  name: z.string().max(120).nullable().optional(),
  role: z.enum(["VIEWER", "ANALYST", "ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const financialRecordSchema = z.object({
  amount: z.coerce.number().positive("Amount must be positive"),
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.string().min(1).max(64),
  date: z.coerce.date(),
  notes: z.string().max(2000).optional(),
});

export const updateFinancialRecordSchema = financialRecordSchema.partial();

export const listRecordsQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  category: z.string().optional(),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export const dashboardQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const trendsQuerySchema = dashboardQuerySchema.extend({
  granularity: z.enum(["week", "month"]).optional().default("month"),
});

export const recentQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

function formatZodError(err: z.ZodError) {
  return err.errors.map((e) => `${e.path.join(".") || "body"}: ${e.message}`).join("; ");
}

export function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  body: unknown
): z.output<T> {
  const r = schema.safeParse(body);
  if (!r.success) {
    throw new AppError(400, formatZodError(r.error), "VALIDATION_ERROR");
  }
  return r.data;
}

export function parseQuery<T extends z.ZodTypeAny>(
  schema: T,
  query: unknown
): z.output<T> {
  const r = schema.safeParse(query);
  if (!r.success) {
    throw new AppError(400, formatZodError(r.error), "VALIDATION_ERROR");
  }
  return r.data;
}

export function parseParams<T extends z.ZodTypeAny>(
  schema: T,
  params: unknown
): z.output<T> {
  const r = schema.safeParse(params);
  if (!r.success) {
    throw new AppError(400, formatZodError(r.error), "VALIDATION_ERROR");
  }
  return r.data;
}
