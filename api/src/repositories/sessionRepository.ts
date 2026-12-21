import { query } from "../db.js";
import type { Role, UserRecord } from "../types.js";

type SessionUserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
};

export async function insertSession(id: string, userId: number): Promise<void> {
  await query(`INSERT INTO sessions (id, user_id) VALUES ($1, $2)`, [id, userId]);
}

export async function deleteSession(id: string): Promise<void> {
  await query(`DELETE FROM sessions WHERE id = $1`, [id]);
}

export async function findUserBySessionId(sessionId: string): Promise<UserRecord | null> {
  const result = await query<SessionUserRow>(
    `SELECT u.id, u.name, u.email, u.password_hash, u.role
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = $1`,
    [sessionId],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
  };
}
