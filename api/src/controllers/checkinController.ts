import type { FastifyReply, FastifyRequest } from "fastify";
import { HttpError } from "../httpError.js";
import { checkInTicket } from "../services/checkinService.js";
import { sendError } from "./eventController.js";

export async function checkInController(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const body = (request.body ?? {}) as { code?: unknown };
  try {
    if (!request.user) {
      throw new HttpError(401, "unauthenticated");
    }
    const result = await checkInTicket(request.user, id, body.code);
    return reply.send(result);
  } catch (error) {
    return sendError(reply, error);
  }
}
