import type { FastifyInstance } from "fastify";
import { authenticate } from "../middleware/auth.js";
import { requireDashboardAccess } from "../middleware/rbac.js";
import {
  dashboardQuerySchema,
  parseQuery,
  recentQuerySchema,
  trendsQuerySchema,
} from "../schemas/validation.js";
import * as dashboardService from "../services/dashboard.service.js";

export async function dashboardRoutes(app: FastifyInstance) {
  app.get(
    "/dashboard/summary",
    { preHandler: [authenticate] },
    async (request) => {
      requireDashboardAccess(request);
      const q = parseQuery(dashboardQuerySchema, request.query);
      return dashboardService.getSummary(app.prisma, q);
    }
  );

  app.get(
    "/dashboard/by-category",
    { preHandler: [authenticate] },
    async (request) => {
      requireDashboardAccess(request);
      const q = parseQuery(dashboardQuerySchema, request.query);
      return dashboardService.getCategoryTotals(app.prisma, q);
    }
  );

  app.get(
    "/dashboard/trends",
    { preHandler: [authenticate] },
    async (request) => {
      requireDashboardAccess(request);
      const q = parseQuery(trendsQuerySchema, request.query);
      return dashboardService.getTrends(app.prisma, q);
    }
  );

  app.get(
    "/dashboard/recent",
    { preHandler: [authenticate] },
    async (request) => {
      requireDashboardAccess(request);
      const dq = parseQuery(dashboardQuerySchema, request.query);
      const rq = parseQuery(recentQuerySchema, request.query);
      return dashboardService.getRecentActivity(app.prisma, dq, rq.limit);
    }
  );
}
