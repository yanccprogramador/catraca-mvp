import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  credentials: true,
});
await app.register(cookie, {
  secret: process.env.SESSION_SECRET ?? "catraca-session",
});

app.get("/health", async () => ({ ok: true }));

const port = Number(process.env.PORT ?? 3080);
await app.listen({ port, host: "0.0.0.0" });
