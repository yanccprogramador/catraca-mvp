import { query } from "../db.js";

export type OrganizerEvent = {
  id: string;
  organizerId: number;
  name: string;
  startsAt: string;
  location: string;
  capacity: number;
  priceCents: number;
  status: string;
};

type EventRow = {
  id: string;
  organizer_id: number;
  name: string;
  starts_at: Date;
  location: string;
  capacity: number;
  price_cents: number;
  status: string;
};

export async function listEventsByOrganizer(organizerId: number): Promise<OrganizerEvent[]> {
  const result = await query<EventRow>(
    `SELECT id, organizer_id, name, starts_at, location, capacity, price_cents, status
     FROM events
     WHERE organizer_id = $1
     ORDER BY starts_at`,
    [organizerId],
  );
  return result.rows.map((row) => ({
    id: row.id,
    organizerId: row.organizer_id,
    name: row.name,
    startsAt: row.starts_at.toISOString(),
    location: row.location,
    capacity: row.capacity,
    priceCents: row.price_cents,
    status: row.status,
  }));
}
