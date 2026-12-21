import type { FastifyInstance } from "fastify";
import { listEvents } from "../controllers/organizerController.js";

export async function registerOrganizerRoutes(app: FastifyInstance) {
  app.get("/api/organizer/events", listEvents);
}
