import type { FastifyInstance } from "fastify";
import { authenticate } from "../middleware/auth.js";
import { requireAdmin, requireRecordRead } from "../middleware/rbac.js";
import {
  financialRecordSchema,
  listRecordsQuerySchema,
  parseBody,
  parseParams,
  parseQuery,
  updateFinancialRecordSchema,
} from "../schemas/validation.js";
import * as recordService from "../services/record.service.js";
import { z } from "zod";

const idParamSchema = z.object({ id: z.string().min(1) });

function serializeRecord<T extends { amount: { toNumber: () => number }; date: Date }>(
  r: T
) {
  return {
    ...r,
    amount: r.amount.toNumber(),
    date: r.date.toISOString(),
  };
}

export async function recordRoutes(app: FastifyInstance) {
  app.get(
    "/records",
    { preHandler: [authenticate] },
    async (request) => {
      requireRecordRead(request);
      const q = parseQuery(listRecordsQuerySchema, request.query);
      const { items, total } = await recordService.listRecords(app.prisma, q);
      return {
        items: items.map((row) => ({
          ...serializeRecord(row),
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
          deletedAt: row.deletedAt?.toISOString() ?? null,
        })),
        total,
        limit: q.limit,
        offset: q.offset,
      };
    }
  );

  app.get(
    "/records/:id",
    { preHandler: [authenticate] },
    async (request) => {
      requireRecordRead(request);
      const { id } = parseParams(idParamSchema, request.params);
      const row = await recordService.getRecordById(app.prisma, id);
      return {
        ...serializeRecord(row),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        deletedAt: row.deletedAt?.toISOString() ?? null,
        createdBy: row.createdBy,
      };
    }
  );

  app.post(
    "/records",
    { preHandler: [authenticate] },
    async (request, reply) => {
      requireAdmin(request);
      const body = parseBody(financialRecordSchema, request.body);
      const row = await recordService.createRecord(
        app.prisma,
        body,
        request.authUser.id
      );
      reply.status(201);
      return {
        ...serializeRecord(row),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        createdBy: row.createdBy,
      };
    }
  );

  app.patch(
    "/records/:id",
    { preHandler: [authenticate] },
    async (request) => {
      requireAdmin(request);
      const { id } = parseParams(idParamSchema, request.params);
      const body = parseBody(updateFinancialRecordSchema, request.body);
      const row = await recordService.updateRecord(app.prisma, id, body);
      return {
        ...serializeRecord(row),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        createdBy: row.createdBy,
      };
    }
  );

  app.delete(
    "/records/:id",
    { preHandler: [authenticate] },
    async (request, reply) => {
      requireAdmin(request);
      const { id } = parseParams(idParamSchema, request.params);
      await recordService.softDeleteRecord(app.prisma, id);
      reply.status(204);
    }
  );
}
