import type { FastifyInstance } from "fastify";
import {
  getTicketController,
  myTicketsController,
  purchaseEventController,
} from "../controllers/purchaseController.js";
import { loadSessionUser, requireParticipant } from "../plugins/auth.js";

export async function purchaseRoutes(app: FastifyInstance): Promise<void> {
  app.post("/api/events/:id/purchases", { preHandler: requireParticipant }, purchaseEventController);
  app.get("/api/me/tickets", { preHandler: requireParticipant }, myTicketsController);
  app.get("/api/me/tickets/:id", { preHandler: loadSessionUser }, getTicketController);
}
