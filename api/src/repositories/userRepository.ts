import { query } from "../db.js";
import type { SessionUser, UserRole } from "../types.js";

type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
};

function toSessionUser(row: UserRow): SessionUser {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

export async function findUserByEmail(email: string): Promise<(SessionUser & { passwordHash: string }) | null> {
  const result = await query<UserRow>(
    `SELECT id, name, email, password_hash, role FROM users WHERE email = $1`,
    [email],
  );
  const row = result.rows[0];
  if (!row) return null;
  return { ...toSessionUser(row), passwordHash: row.password_hash };
}

export async function findUserById(id: number): Promise<SessionUser | null> {
  const result = await query<UserRow>(
    `SELECT id, name, email, password_hash, role FROM users WHERE id = $1`,
    [id],
  );
  const row = result.rows[0];
  return row ? toSessionUser(row) : null;
}
