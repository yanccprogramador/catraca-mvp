import { randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "../password.js";
import { findUserByEmail, insertParticipant } from "../repositories/userRepository.js";
import {
  deleteSession,
  findUserBySessionId,
  insertSession,
} from "../repositories/sessionRepository.js";
import type { PublicUser, UserRecord } from "../types.js";

export class AuthError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function requireText(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new AuthError(400, `${field} é obrigatório`);
  }
  return value.trim();
}

export async function registerParticipant(input: {
  name: unknown;
  email: unknown;
  password: unknown;
}): Promise<PublicUser> {
  const name = requireText(input.name, "nome");
  const email = normalizeEmail(requireText(input.email, "e-mail"));
  const password = requireText(input.password, "senha");

  if (!email.includes("@")) {
    throw new AuthError(400, "e-mail inválido");
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    throw new AuthError(409, "e-mail já cadastrado");
  }

  try {
    const user = await insertParticipant({
      name,
      email,
      passwordHash: hashPassword(password),
    });
    return toPublicUser(user);
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    if (code === "23505") {
      throw new AuthError(409, "e-mail já cadastrado");
    }
    throw error;
  }
}

export async function login(input: {
  email: unknown;
  password: unknown;
}): Promise<{ sessionId: string; user: PublicUser }> {
  const email = normalizeEmail(requireText(input.email, "e-mail"));
  const password = requireText(input.password, "senha");
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new AuthError(401, "credenciais inválidas");
  }

  const sessionId = randomBytes(32).toString("hex");
  await insertSession(sessionId, user.id);
  return { sessionId, user: toPublicUser(user) };
}

export async function logout(sessionId: string | undefined): Promise<void> {
  if (sessionId) {
    await deleteSession(sessionId);
  }
}

export async function getSessionUser(sessionId: string | undefined): Promise<PublicUser | null> {
  if (!sessionId) return null;
  const user = await findUserBySessionId(sessionId);
  return user ? toPublicUser(user) : null;
}

export const getUserBySessionId = getSessionUser;
