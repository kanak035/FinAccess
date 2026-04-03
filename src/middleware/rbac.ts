import type { Role } from "@prisma/client";
import type { FastifyRequest } from "fastify";
import { AppError } from "../lib/errors.js";

const DASHBOARD_ROLES: Role[] = ["VIEWER", "ANALYST", "ADMIN"];
const RECORD_READ_ROLES: Role[] = ["ANALYST", "ADMIN"];

export function requireAdmin(request: FastifyRequest) {
  if (request.authUser.role !== "ADMIN") {
    throw new AppError(403, "Admin role required", "FORBIDDEN");
  }
}

/** Viewer + Analyst + Admin — summary endpoints only */
export function requireDashboardAccess(request: FastifyRequest) {
  if (!DASHBOARD_ROLES.includes(request.authUser.role)) {
    throw new AppError(403, "Insufficient permissions", "FORBIDDEN");
  }
}

/** Analyst + Admin — list/detail financial records (not available to Viewer) */
export function requireRecordRead(request: FastifyRequest) {
  if (!RECORD_READ_ROLES.includes(request.authUser.role)) {
    throw new AppError(
      403,
      "Analyst or Admin role required to access raw records",
      "FORBIDDEN"
    );
  }
}
