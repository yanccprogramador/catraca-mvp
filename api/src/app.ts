import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import { registerAuthRoutes } from "./routes/authRoutes.js";
import { checkinRoutes } from "./routes/checkinRoutes.js";
import { dashboardRoutes } from "./routes/dashboardRoutes.js";
import { eventRoutes } from "./routes/eventRoutes.js";
import { partnerRoutes } from "./routes/partnerRoutes.js";
import { purchaseRoutes } from "./routes/purchaseRoutes.js";

export async function buildApp() {
  const app = Fastify({ logger: false });

  await app.register(cors, {
    origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  });
  await app.register(cookie, {
    secret: process.env.SESSION_SECRET ?? "catraca-session",
  });

  app.decorateRequest("user", null);
  app.get("/health", async () => ({ ok: true }));
  await registerAuthRoutes(app);
  await app.register(eventRoutes);
  await app.register(purchaseRoutes);
  await app.register(partnerRoutes);
  await app.register(checkinRoutes);
  await app.register(dashboardRoutes);

  return app;
}
