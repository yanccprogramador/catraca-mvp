import type { FastifyInstance } from "fastify";
import { getEventDashboardController } from "../controllers/dashboardController.js";
import { requireOrganizer } from "../plugins/auth.js";

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    "/api/organizer/events/:id/dashboard",
    { preHandler: requireOrganizer },
    getEventDashboardController,
  );
}
