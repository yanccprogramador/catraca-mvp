import { query } from "../db.js";
import type { Role, UserRecord } from "../types.js";

type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
};

function toRecord(row: UserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
  };
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const result = await query<UserRow>(
    `SELECT id, name, email, password_hash, role FROM users WHERE email = $1`,
    [email],
  );
  return result.rows[0] ? toRecord(result.rows[0]) : null;
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  const result = await query<UserRow>(
    `SELECT id, name, email, password_hash, role FROM users WHERE id = $1`,
    [id],
  );
  return result.rows[0] ? toRecord(result.rows[0]) : null;
}

export async function insertParticipant(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const result = await query<UserRow>(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'participant')
     RETURNING id, name, email, password_hash, role`,
    [input.name, input.email, input.passwordHash],
  );
  return toRecord(result.rows[0]);
}
