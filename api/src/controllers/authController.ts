import type { FastifyReply, FastifyRequest } from "fastify";
import {
  AuthError,
  getSessionUser,
  login,
  logout,
  registerParticipant,
} from "../services/authService.js";
import { SESSION_COOKIE, sessionCookieOptions } from "../sessionCookie.js";

function readBody(request: FastifyRequest): Record<string, unknown> {
  if (request.body && typeof request.body === "object") {
    return request.body as Record<string, unknown>;
  }
  return {};
}

function sendAuthError(reply: FastifyReply, error: unknown) {
  if (error instanceof AuthError) {
    return reply.code(error.status).send({ error: error.message });
  }
  throw error;
}

export async function register(request: FastifyRequest, reply: FastifyReply) {
  try {
    const body = readBody(request);
    const user = await registerParticipant({
      name: body.name,
      email: body.email,
      password: body.password,
    });
    return reply.code(201).send(user);
  } catch (error) {
    return sendAuthError(reply, error);
  }
}

export async function loginUser(request: FastifyRequest, reply: FastifyReply) {
  try {
    const body = readBody(request);
    const { sessionId, user } = await login({
      email: body.email,
      password: body.password,
    });
    reply.setCookie(SESSION_COOKIE, sessionId, sessionCookieOptions);
    return reply.send(user);
  } catch (error) {
    return sendAuthError(reply, error);
  }
}

export async function logoutUser(request: FastifyRequest, reply: FastifyReply) {
  await logout(request.cookies[SESSION_COOKIE]);
  reply.clearCookie(SESSION_COOKIE, sessionCookieOptions);
  return reply.code(204).send();
}

export async function me(request: FastifyRequest, reply: FastifyReply) {
  const user = await getSessionUser(request.cookies[SESSION_COOKIE]);
  if (!user) {
    return reply.code(401).send({ error: "não autenticado" });
  }
  return reply.send(user);
}

export { SESSION_COOKIE };
