import type { Role, UserStatus } from "@prisma/client";

declare module "fastify" {
  interface FastifyRequest {
    authUser: {
      id: string;
      email: string;
      role: Role;
      status: UserStatus;
    };
  }
}
