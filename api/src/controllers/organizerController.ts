import type { FastifyReply, FastifyRequest } from "fastify";
import { getSessionUser } from "../services/authService.js";
import { AccessError, listOrganizerEvents } from "../services/organizerService.js";
import { SESSION_COOKIE } from "../sessionCookie.js";

export async function listEvents(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getSessionUser(request.cookies[SESSION_COOKIE]);
    const events = await listOrganizerEvents(user);
    return reply.send({ events });
  } catch (error) {
    if (error instanceof AccessError) {
      return reply.code(error.status).send({ error: error.message });
    }
    throw error;
  }
}
