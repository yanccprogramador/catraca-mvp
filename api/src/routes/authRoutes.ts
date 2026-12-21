import type { FastifyInstance } from "fastify";
import { loginUser, logoutUser, me, register } from "../controllers/authController.js";

export async function registerAuthRoutes(app: FastifyInstance) {
  app.post("/api/auth/register", register);
  app.post("/api/auth/login", loginUser);
  app.post("/api/auth/logout", logoutUser);
  app.get("/api/auth/me", me);
}

export const authRoutes = registerAuthRoutes;
