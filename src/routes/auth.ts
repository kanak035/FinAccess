import type { FastifyInstance } from "fastify";
import { AppError } from "../lib/errors.js";
import { verifyPassword } from "../lib/password.js";
import { loginSchema, parseBody } from "../schemas/validation.js";

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/login", async (request, reply) => {
    const body = parseBody(loginSchema, request.body);
    const user = await app.prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
    });
    if (!user) {
      throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }
    if (user.status !== "ACTIVE") {
      throw new AppError(403, "Account is inactive", "INACTIVE_USER");
    }
    const ok = await verifyPassword(body.password, user.passwordHash);
    if (!ok) {
      throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    const token = await reply.jwtSign({
      sub: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    });

    return {
      accessToken: token,
      tokenType: "Bearer",
      expiresIn: "7d",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    };
  });
}
