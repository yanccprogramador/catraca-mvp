import type { FastifyReply, FastifyRequest } from "fastify";
import { HttpError } from "../httpError.js";
import { getOrganizerEventDashboard } from "../services/dashboardService.js";

export async function getEventDashboardController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const params = request.params as { id: string };
  try {
    const dashboard = await getOrganizerEventDashboard(request.user!, params.id);
    reply.code(200).send(dashboard);
  } catch (error) {
    if (error instanceof HttpError) {
      reply.code(error.statusCode).send({ error: error.code });
      return;
    }
    throw error;
  }
}
