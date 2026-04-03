import type { Prisma } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { AppError } from "../lib/errors.js";
import { hashPassword } from "../lib/password.js";
import { authenticate } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/rbac.js";
import {
  createUserSchema,
  parseBody,
  parseParams,
  updateUserSchema,
} from "../schemas/validation.js";
import { z } from "zod";

const idParamSchema = z.object({ id: z.string().min(1) });

export async function userRoutes(app: FastifyInstance) {
  app.get(
    "/users/me",
    { preHandler: [authenticate] },
    async (request) => {
      const u = await app.prisma.user.findUniqueOrThrow({
        where: { id: request.authUser.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });
      return u;
    }
  );

  app.get(
    "/users",
    { preHandler: [authenticate] },
    async (request, reply) => {
      requireAdmin(request);
      const users = await app.prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });
      return { users };
    }
  );

  app.get(
    "/users/:id",
    { preHandler: [authenticate] },
    async (request, reply) => {
      requireAdmin(request);
      const { id } = parseParams(idParamSchema, request.params);
      const user = await app.prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });
      if (!user) {
        throw new AppError(404, "User not found", "NOT_FOUND");
      }
      return user;
    }
  );

  app.post(
    "/users",
    { preHandler: [authenticate] },
    async (request, reply) => {
      requireAdmin(request);
      const body = parseBody(createUserSchema, request.body);
      const existing = await app.prisma.user.findUnique({
        where: { email: body.email.toLowerCase() },
      });
      if (existing) {
        throw new AppError(409, "Email already registered", "CONFLICT");
      }
      const passwordHash = await hashPassword(body.password);
      const user = await app.prisma.user.create({
        data: {
          email: body.email.toLowerCase(),
          passwordHash,
          name: body.name,
          role: body.role,
          status: body.status ?? "ACTIVE",
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });
      reply.status(201);
      return user;
    }
  );

  app.patch(
    "/users/:id",
    { preHandler: [authenticate] },
    async (request, reply) => {
      requireAdmin(request);
      const { id } = parseParams(idParamSchema, request.params);
      const body = parseBody(updateUserSchema, request.body);
      const existing = await app.prisma.user.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, "User not found", "NOT_FOUND");
      }
      if (body.email && body.email.toLowerCase() !== existing.email) {
        const clash = await app.prisma.user.findUnique({
          where: { email: body.email.toLowerCase() },
        });
        if (clash) {
          throw new AppError(409, "Email already in use", "CONFLICT");
        }
      }
      const data: Prisma.UserUpdateInput = {};
      if (body.email !== undefined) data.email = body.email.toLowerCase();
      if (body.name !== undefined) data.name = body.name;
      if (body.role !== undefined) data.role = body.role;
      if (body.status !== undefined) data.status = body.status;
      if (body.password !== undefined) {
        data.passwordHash = await hashPassword(body.password);
      }
      const user = await app.prisma.user.update({
        where: { id },
        data,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });
      return user;
    }
  );
}
