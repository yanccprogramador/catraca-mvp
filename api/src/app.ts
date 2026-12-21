import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import { registerAuthRoutes } from "./routes/authRoutes.js";
import { registerOrganizerRoutes } from "./routes/organizerRoutes.js";

export async function buildApp() {
  const app = Fastify({ logger: false });

  await app.register(cors, {
    origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  });
  await app.register(cookie, {
    secret: process.env.SESSION_SECRET ?? "catraca-session",
  });

  app.get("/health", async () => ({ ok: true }));
  await registerAuthRoutes(app);
  await registerOrganizerRoutes(app);

  return app;
}
