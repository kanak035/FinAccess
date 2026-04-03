import type { PrismaClient } from "@prisma/client";
import { dashboardQuerySchema, trendsQuerySchema } from "../schemas/validation.js";
import type { z } from "zod";

type DashboardQuery = z.infer<typeof dashboardQuerySchema>;
type TrendsQuery = z.infer<typeof trendsQuerySchema>;

function baseWhere(q: DashboardQuery) {
  const where: {
    deletedAt: null;
    date?: { gte?: Date; lte?: Date };
  } = { deletedAt: null };
  if (q.from || q.to) {
    where.date = {};
    if (q.from) where.date.gte = q.from;
    if (q.to) where.date.lte = q.to;
  }
  return where;
}

export async function getSummary(prisma: PrismaClient, q: DashboardQuery) {
  const where = baseWhere(q);
  const [incomeAgg, expenseAgg] = await Promise.all([
    prisma.financialRecord.aggregate({
      where: { ...where, type: "INCOME" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.financialRecord.aggregate({
      where: { ...where, type: "EXPENSE" },
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  const totalIncome = incomeAgg._sum.amount?.toNumber() ?? 0;
  const totalExpenses = expenseAgg._sum.amount?.toNumber() ?? 0;

  return {
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
    incomeEntryCount: incomeAgg._count,
    expenseEntryCount: expenseAgg._count,
    period: {
      from: q.from?.toISOString() ?? null,
      to: q.to?.toISOString() ?? null,
    },
  };
}

export async function getCategoryTotals(prisma: PrismaClient, q: DashboardQuery) {
  const where = baseWhere(q);
  const rows = await prisma.financialRecord.groupBy({
    by: ["category", "type"],
    where,
    _sum: { amount: true },
  });

  const byCategory: Record<
    string,
    { income: number; expense: number; net: number }
  > = {};

  for (const row of rows) {
    const cat = row.category;
    if (!byCategory[cat]) {
      byCategory[cat] = { income: 0, expense: 0, net: 0 };
    }
    const amt = row._sum.amount?.toNumber() ?? 0;
    if (row.type === "INCOME") {
      byCategory[cat].income += amt;
    } else {
      byCategory[cat].expense += amt;
    }
  }

  for (const k of Object.keys(byCategory)) {
    const b = byCategory[k];
    b.net = b.income - b.expense;
  }

  return { categories: byCategory };
}

export async function getTrends(prisma: PrismaClient, q: TrendsQuery) {
  const where = baseWhere(q);
  const records = await prisma.financialRecord.findMany({
    where,
    select: { amount: true, type: true, date: true },
    orderBy: { date: "asc" },
  });

  const granularity = q.granularity ?? "month";
  const bucketKey = (d: Date) => {
    if (granularity === "month") {
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    }
    const start = new Date(d);
    const day = start.getUTCDay();
    const diff = (day + 6) % 7;
    start.setUTCDate(start.getUTCDate() - diff);
    return start.toISOString().slice(0, 10);
  };

  const buckets: Record<
    string,
    { income: number; expense: number; net: number }
  > = {};

  for (const r of records) {
    const key = bucketKey(new Date(r.date));
    if (!buckets[key]) {
      buckets[key] = { income: 0, expense: 0, net: 0 };
    }
    const n = r.amount.toNumber();
    if (r.type === "INCOME") {
      buckets[key].income += n;
    } else {
      buckets[key].expense += n;
    }
  }

  for (const k of Object.keys(buckets)) {
    const b = buckets[k];
    b.net = b.income - b.expense;
  }

  const orderedKeys = Object.keys(buckets).sort();
  return {
    granularity,
    points: orderedKeys.map((period) => ({
      period,
      ...buckets[period],
    })),
  };
}

export async function getRecentActivity(
  prisma: PrismaClient,
  q: DashboardQuery,
  limit: number
) {
  const where = baseWhere(q);
  const items = await prisma.financialRecord.findMany({
    where,
    orderBy: { date: "desc" },
    take: limit,
    select: {
      id: true,
      amount: true,
      type: true,
      category: true,
      date: true,
      notes: true,
      createdAt: true,
    },
  });

  return {
    items: items.map((i) => ({
      ...i,
      amount: i.amount.toNumber(),
      date: i.date.toISOString(),
      createdAt: i.createdAt.toISOString(),
    })),
  };
}
