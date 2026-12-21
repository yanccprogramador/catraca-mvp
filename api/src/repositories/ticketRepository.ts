import { query } from "../db.js";

export async function countOccupiedSeats(eventId: string): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count
     FROM tickets
     WHERE event_id = $1 AND status IN ('pending', 'confirmed')`,
    [eventId],
  );
  return Number(result.rows[0]?.count ?? 0);
}
