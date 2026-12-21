import type { FastifyInstance } from "fastify";
import {
  cancelOrganizerEventController,
  createEventController,
  editOrganizerEventController,
  getOrganizerEventController,
  listOrganizerEventsController,
  listPublicEventsController,
  publishOrganizerEventController,
} from "../controllers/eventController.js";
import { requireOrganizer } from "../plugins/auth.js";

export async function eventRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/events", listPublicEventsController);

  app.post("/api/organizer/events", { preHandler: requireOrganizer }, createEventController);
  app.get("/api/organizer/events", { preHandler: requireOrganizer }, listOrganizerEventsController);
  app.get("/api/organizer/events/:id", { preHandler: requireOrganizer }, getOrganizerEventController);
  app.patch("/api/organizer/events/:id", { preHandler: requireOrganizer }, editOrganizerEventController);
  app.post("/api/organizer/events/:id/publish", { preHandler: requireOrganizer }, publishOrganizerEventController);
  app.post("/api/organizer/events/:id/cancel", { preHandler: requireOrganizer }, cancelOrganizerEventController);
}
