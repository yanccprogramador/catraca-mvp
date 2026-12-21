import type pg from "pg";
import { query } from "../db.js";
import type { EventRecord, EventStatus } from "../types.js";

type EventRow = {
  id: string;
  organizer_id: number;
  name: string;
  starts_at: Date;
  location: string;
  capacity: number;
  price_cents: number;
  status: EventStatus;
};

function toEvent(row: EventRow): EventRecord {
  return {
    id: row.id,
    organizerId: row.organizer_id,
    name: row.name,
    startsAt: row.starts_at,
    location: row.location,
    capacity: row.capacity,
    priceCents: row.price_cents,
    status: row.status,
  };
}

const eventColumns = `id, organizer_id, name, starts_at, location, capacity, price_cents, status`;

export async function insertEvent(event: EventRecord): Promise<EventRecord> {
  const result = await query<EventRow>(
    `INSERT INTO events (id, organizer_id, name, starts_at, location, capacity, price_cents, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${eventColumns}`,
    [
      event.id,
      event.organizerId,
      event.name,
      event.startsAt.toISOString(),
      event.location,
      event.capacity,
      event.priceCents,
      event.status,
    ],
  );
  return toEvent(result.rows[0]);
}

export async function listPublishedEvents(): Promise<EventRecord[]> {
  const result = await query<EventRow>(
    `SELECT ${eventColumns}
     FROM events
     WHERE status = 'published'
     ORDER BY starts_at ASC`,
  );
  return result.rows.map(toEvent);
}

export async function listEventsByOrganizer(organizerId: number): Promise<EventRecord[]> {
  const result = await query<EventRow>(
    `SELECT ${eventColumns}
     FROM events
     WHERE organizer_id = $1
     ORDER BY starts_at ASC`,
    [organizerId],
  );
  return result.rows.map(toEvent);
}

export async function findEventById(id: string): Promise<EventRecord | null> {
  const result = await query<EventRow>(
    `SELECT ${eventColumns} FROM events WHERE id = $1`,
    [id],
  );
  return result.rows[0] ? toEvent(result.rows[0]) : null;
}

export async function findEventByIdForShare(id: string, client: pg.PoolClient): Promise<EventRecord | null> {
  const result = await client.query<EventRow>(
    `SELECT ${eventColumns} FROM events WHERE id = $1 FOR SHARE`,
    [id],
  );
  return result.rows[0] ? toEvent(result.rows[0]) : null;
}

export async function updateEvent(event: EventRecord): Promise<EventRecord | null> {
  const result = await query<EventRow>(
    `UPDATE events
     SET name = $2, starts_at = $3, location = $4, capacity = $5, price_cents = $6, status = $7
     WHERE id = $1 AND status <> 'cancelled'
     RETURNING ${eventColumns}`,
    [
      event.id,
      event.name,
      event.startsAt.toISOString(),
      event.location,
      event.capacity,
      event.priceCents,
      event.status,
    ],
  );
  return result.rows[0] ? toEvent(result.rows[0]) : null;
}

export async function lockEventById(id: string, client: pg.PoolClient): Promise<EventRecord | null> {
  const result = await client.query<EventRow>(
    `SELECT ${eventColumns} FROM events WHERE id = $1 FOR UPDATE`,
    [id],
  );
  return result.rows[0] ? toEvent(result.rows[0]) : null;
}

export async function markEventCancelled(id: string, client: pg.PoolClient): Promise<EventRecord> {
  const result = await client.query<EventRow>(
    `UPDATE events SET status = 'cancelled' WHERE id = $1 RETURNING ${eventColumns}`,
    [id],
  );
  return toEvent(result.rows[0]);
}
