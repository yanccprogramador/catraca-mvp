import type { FastifyInstance } from "fastify";
import { checkInController } from "../controllers/checkinController.js";
import { requireOrganizer } from "../plugins/auth.js";

export async function checkinRoutes(app: FastifyInstance): Promise<void> {
  app.post("/api/organizer/events/:id/check-in", { preHandler: requireOrganizer }, checkInController);
}
