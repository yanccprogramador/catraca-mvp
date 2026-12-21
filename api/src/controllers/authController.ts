import type { FastifyReply, FastifyRequest } from "fastify";
import { getUserBySessionId, login, logout } from "../services/authService.js";

const SESSION_COOKIE = "catraca_session";

function readCredentials(body: unknown): { email: string; password: string } | null {
  if (!body || typeof body !== "object") return null;
  const { email, password } = body as { email?: unknown; password?: unknown };
  if (typeof email !== "string" || typeof password !== "string") return null;
  const trimmed = email.trim();
  if (!trimmed || !password) return null;
  return { email: trimmed, password };
}

export async function loginController(request: FastifyRequest, reply: FastifyReply) {
  const credentials = readCredentials(request.body);
  if (!credentials) {
    return reply.code(422).send({ error: "invalid_request" });
  }
  const result = await login(credentials.email, credentials.password);
  if (!result) {
    return reply.code(401).send({ error: "invalid_credentials" });
  }
  reply.setCookie(SESSION_COOKIE, result.sessionId, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
  });
  return reply.send({ user: result.user });
}

export async function meController(request: FastifyRequest, reply: FastifyReply) {
  const user = await getUserBySessionId(request.cookies[SESSION_COOKIE]);
  if (!user) {
    return reply.code(401).send({ error: "unauthenticated" });
  }
  return reply.send({ user });
}

export async function logoutController(request: FastifyRequest, reply: FastifyReply) {
  await logout(request.cookies[SESSION_COOKIE]);
  reply.clearCookie(SESSION_COOKIE, { path: "/" });
  return reply.send({ ok: true });
}

export { SESSION_COOKIE };
