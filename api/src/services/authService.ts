import { randomBytes } from "node:crypto";
import { verifyPassword } from "../password.js";
import { findUserByEmail, findUserById } from "../repositories/userRepository.js";
import {
  createSession,
  deleteSession,
  findUserIdBySessionId,
} from "../repositories/sessionRepository.js";
import type { SessionUser } from "../types.js";

export async function login(email: string, password: string): Promise<{ sessionId: string; user: SessionUser } | null> {
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return null;
  }
  const sessionId = randomBytes(32).toString("hex");
  await createSession(sessionId, user.id);
  return {
    sessionId,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

export async function getUserBySessionId(sessionId: string | undefined): Promise<SessionUser | null> {
  if (!sessionId) return null;
  const userId = await findUserIdBySessionId(sessionId);
  if (!userId) return null;
  return findUserById(userId);
}

export async function logout(sessionId: string | undefined): Promise<void> {
  if (!sessionId) return;
  await deleteSession(sessionId);
}
