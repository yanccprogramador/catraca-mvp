import type { FastifyError, FastifyInstance } from "fastify";
import {
  getPartnerTicketController,
  listPartnerEventsController,
  partnerPurchaseController,
} from "../controllers/partnerController.js";
import { requirePartnerKey } from "../plugins/partnerKey.js";

export async function partnerRoutes(app: FastifyInstance): Promise<void> {
  // onRequest runs before body parsing, so the key is checked before any 4xx about the body.
  app.addHook("onRequest", requirePartnerKey);
  app.setErrorHandler((error: FastifyError, _request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 400 && status < 500) {
      return reply.code(422).send({ error: "invalid_request" });
    }
    return reply.send(error);
  });

  app.get("/api/partner/events", listPartnerEventsController);
  app.post("/api/partner/events/:eventId/purchases", partnerPurchaseController);
  app.get("/api/partner/tickets/:ticketId", getPartnerTicketController);
}
