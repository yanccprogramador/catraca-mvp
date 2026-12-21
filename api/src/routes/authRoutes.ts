import type { FastifyInstance } from "fastify";
import { loginController, logoutController, meController } from "../controllers/authController.js";

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post("/api/auth/login", loginController);
  app.get("/api/auth/me", meController);
  app.post("/api/auth/logout", logoutController);
}
