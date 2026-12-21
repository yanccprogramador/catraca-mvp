import type { FastifyReply, FastifyRequest } from "fastify";
import { SESSION_COOKIE } from "../sessionCookie.js";
import { getSessionUser } from "../services/authService.js";
import type { SessionUser } from "../types.js";

declare module "fastify" {
  interface FastifyRequest {
    user: SessionUser | null;
  }
}

export async function loadSessionUser(request: FastifyRequest): Promise<void> {
  request.user = await getSessionUser(request.cookies[SESSION_COOKIE]);
}

export async function requireOrganizer(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  await loadSessionUser(request);
  if (!request.user || request.user.role !== "organizer") {
    return reply.code(403).send({ error: "forbidden" });
  }
}

export async function requireParticipant(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  await loadSessionUser(request);
  if (!request.user) {
    return reply.code(401).send({ error: "unauthenticated" });
  }
  if (request.user.role !== "participant") {
    return reply.code(403).send({ error: "forbidden" });
  }
}
