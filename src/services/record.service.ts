import type { Prisma, PrismaClient } from "@prisma/client";
import { AppError } from "../lib/errors.js";
import { listRecordsQuerySchema } from "../schemas/validation.js";
import type { z } from "zod";

type ListQuery = z.infer<typeof listRecordsQuerySchema>;

export function buildRecordWhere(
  q: ListQuery
): Prisma.FinancialRecordWhereInput {
  const where: Prisma.FinancialRecordWhereInput = {
    deletedAt: null,
  };
  if (q.from || q.to) {
    where.date = {};
    if (q.from) where.date.gte = q.from;
    if (q.to) where.date.lte = q.to;
  }
  if (q.category) {
    where.category = q.category;
  }
  if (q.type) {
    where.type = q.type;
  }
  return where;
}

export async function listRecords(prisma: PrismaClient, q: ListQuery) {
  const where = buildRecordWhere(q);
  const [items, total] = await Promise.all([
    prisma.financialRecord.findMany({
      where,
      orderBy: { date: "desc" },
      take: q.limit,
      skip: q.offset,
      include: {
        createdBy: { select: { id: true, email: true, name: true } },
      },
    }),
    prisma.financialRecord.count({ where }),
  ]);
  return { items, total };
}

export async function getRecordById(prisma: PrismaClient, id: string) {
  const record = await prisma.financialRecord.findFirst({
    where: { id, deletedAt: null },
    include: {
      createdBy: { select: { id: true, email: true, name: true } },
    },
  });
  if (!record) {
    throw new AppError(404, "Record not found", "NOT_FOUND");
  }
  return record;
}

export async function createRecord(
  prisma: PrismaClient,
  data: {
    amount: number;
    type: "INCOME" | "EXPENSE";
    category: string;
    date: Date;
    notes?: string;
  },
  createdById: string
) {
  return prisma.financialRecord.create({
    data: {
      amount: data.amount,
      type: data.type,
      category: data.category,
      date: data.date,
      notes: data.notes,
      createdById,
    },
    include: {
      createdBy: { select: { id: true, email: true, name: true } },
    },
  });
}

export async function updateRecord(
  prisma: PrismaClient,
  id: string,
  data: Partial<{
    amount: number;
    type: "INCOME" | "EXPENSE";
    category: string;
    date: Date;
    notes: string | null;
  }>
) {
  await getRecordById(prisma, id);
  return prisma.financialRecord.update({
    where: { id },
    data: {
      ...data,
      notes: data.notes === undefined ? undefined : data.notes,
    },
    include: {
      createdBy: { select: { id: true, email: true, name: true } },
    },
  });
}

export async function softDeleteRecord(prisma: PrismaClient, id: string) {
  await getRecordById(prisma, id);
  return prisma.financialRecord.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
