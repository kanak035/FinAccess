import Fastify from "fastify";
import fastifyJwt from "@fastify/jwt";
import { registerPrisma } from "./plugins/prisma.js";
import { authRoutes } from "./routes/auth.js";
import { userRoutes } from "./routes/users.js";
import { recordRoutes } from "./routes/records.js";
import { dashboardRoutes } from "./routes/dashboard.js";
import { AppError, sendError } from "./lib/errors.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 16) {
    throw new Error(
      "JWT_SECRET must be set to a string of at least 16 characters"
    );
  }

  await app.register(fastifyJwt, {
    secret: jwtSecret,
    sign: { expiresIn: "7d" },
  });

  registerPrisma(app);

  app.setErrorHandler((err, request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        error: err.message,
        code: err.code,
      });
    }
    return sendError(reply, err);
  });

  app.get("/health", async () => ({ ok: true }));

  app.get("/", async () => ({
    name: "finance-dashboard-api",
    message:
      "REST API only — no web UI. Use /health, POST /auth/login, and routes under /dashboard, /records, /users.",
    docs: "See README.md in the repository.",
  }));

  app.get("/favicon.ico", async (_request, reply) => reply.status(204).send());

  await authRoutes(app);
  await userRoutes(app);
  await recordRoutes(app);
  await dashboardRoutes(app);

  return app;
}
