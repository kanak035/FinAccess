import type { FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "../lib/errors.js";

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    await request.jwtVerify();
  } catch {
    throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
  }

  const payload = request.user as {
    sub: string;
    email: string;
    role: string;
    status: string;
  };

  const user = await request.server.prisma.user.findUnique({
    where: { id: payload.sub },
  });

  if (!user) {
    throw new AppError(401, "User no longer exists", "USER_NOT_FOUND");
  }

  if (user.status !== "ACTIVE") {
    throw new AppError(403, "Account is inactive", "INACTIVE_USER");
  }

  request.authUser = {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
  };
}
