import type { FastifyReply } from "fastify";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function sendError(reply: FastifyReply, err: unknown) {
  if (err instanceof AppError) {
    return reply.status(err.statusCode).send({
      error: err.message,
      code: err.code,
    });
  }
  const message = err instanceof Error ? err.message : "Internal Server Error";
  reply.log.error(err);
  return reply.status(500).send({ error: message });
}
