import { query } from "../db.js";

export async function createSession(id: string, userId: number): Promise<void> {
  await query(`INSERT INTO sessions (id, user_id) VALUES ($1, $2)`, [id, userId]);
}

export async function findUserIdBySessionId(id: string): Promise<number | null> {
  const result = await query<{ user_id: number }>(
    `SELECT user_id FROM sessions WHERE id = $1`,
    [id],
  );
  return result.rows[0]?.user_id ?? null;
}

export async function deleteSession(id: string): Promise<void> {
  await query(`DELETE FROM sessions WHERE id = $1`, [id]);
}
