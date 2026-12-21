import type pg from "pg";
import { query } from "../db.js";

export type TicketStatus = "pending" | "confirmed" | "declined" | "cancelled" | "refunded";

export type TicketRecord = {
  id: string;
  eventId: string;
  channel: "storefront" | "partner";
  participantId: number | null;
  buyerEmail: string;
  code: string;
  status: TicketStatus;
  checkedIn: boolean;
  priceCents: number;
  createdAt: Date;
};

type TicketRow = {
  id: string;
  event_id: string;
  channel: "storefront" | "partner";
  participant_id: number | null;
  buyer_email: string;
  code: string;
  status: TicketStatus;
  checked_in: boolean;
  price_cents: number;
  created_at: Date;
};

function toTicket(row: TicketRow): TicketRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    channel: row.channel,
    participantId: row.participant_id,
    buyerEmail: row.buyer_email,
    code: row.code,
    status: row.status,
    checkedIn: row.checked_in,
    priceCents: row.price_cents,
    createdAt: row.created_at,
  };
}

const ticketColumns = `id, event_id, channel, participant_id, buyer_email, code, status, checked_in, price_cents, created_at`;

export async function countOccupiedSeats(eventId: string, client?: pg.PoolClient): Promise<number> {
  const sql = `SELECT COUNT(*)::text AS count
     FROM tickets
     WHERE event_id = $1 AND status IN ('pending', 'confirmed')`;
  const result = client
    ? await client.query<{ count: string }>(sql, [eventId])
    : await query<{ count: string }>(sql, [eventId]);
  return Number(result.rows[0]?.count ?? 0);
}

export async function insertTicket(ticket: TicketRecord, client: pg.PoolClient): Promise<TicketRecord> {
  const result = await client.query<TicketRow>(
    `INSERT INTO tickets (id, event_id, channel, participant_id, buyer_email, code, status, checked_in, price_cents)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${ticketColumns}`,
    [
      ticket.id,
      ticket.eventId,
      ticket.channel,
      ticket.participantId,
      ticket.buyerEmail,
      ticket.code,
      ticket.status,
      ticket.checkedIn,
      ticket.priceCents,
    ],
  );
  return toTicket(result.rows[0]);
}

export async function findTicketById(id: string): Promise<TicketRecord | null> {
  const result = await query<TicketRow>(`SELECT ${ticketColumns} FROM tickets WHERE id = $1`, [id]);
  return result.rows[0] ? toTicket(result.rows[0]) : null;
}

export async function findTicketByCodeForUpdate(
  code: string,
  client: pg.PoolClient,
): Promise<TicketRecord | null> {
  const result = await client.query<TicketRow>(
    `SELECT ${ticketColumns} FROM tickets WHERE code = $1 FOR UPDATE`,
    [code],
  );
  return result.rows[0] ? toTicket(result.rows[0]) : null;
}

export async function markTicketCheckedIn(ticketId: string, client: pg.PoolClient): Promise<boolean> {
  const result = await client.query(
    `UPDATE tickets SET checked_in = true WHERE id = $1 AND checked_in = false`,
    [ticketId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function listTicketsByParticipant(participantId: number): Promise<
  Array<TicketRecord & { eventName: string }>
> {
  const result = await query<TicketRow & { event_name: string }>(
    `SELECT t.id, t.event_id, t.channel, t.participant_id, t.buyer_email, t.code, t.status, t.checked_in, t.price_cents, t.created_at, e.name AS event_name
     FROM tickets t
     JOIN events e ON e.id = t.event_id
     WHERE t.participant_id = $1
     ORDER BY t.created_at DESC`,
    [participantId],
  );
  return result.rows.map((row) => ({ ...toTicket(row), eventName: row.event_name }));
}

export async function settleTicketsForCancelledEvent(
  eventId: string,
  client: pg.PoolClient,
): Promise<{ refunded: number; cancelled: number }> {
  const result = await client.query<{ status: TicketStatus }>(
    `UPDATE tickets
     SET status = CASE WHEN status = 'confirmed' THEN 'refunded' ELSE 'cancelled' END
     WHERE event_id = $1 AND status IN ('pending', 'confirmed')
     RETURNING status`,
    [eventId],
  );
  return {
    refunded: result.rows.filter((row) => row.status === "refunded").length,
    cancelled: result.rows.filter((row) => row.status === "cancelled").length,
  };
}

export async function applyGatewayDecision(
  ticketId: string,
  status: "confirmed" | "declined",
): Promise<void> {
  await query(
    `UPDATE tickets
     SET status = $2
     WHERE id = $1
       AND status = 'pending'
       AND EXISTS (
         SELECT 1 FROM events e
         WHERE e.id = tickets.event_id AND e.status <> 'cancelled'
       )`,
    [ticketId, status],
  );
}

export type EventDashboardCounts = {
  confirmed: number;
  pending: number;
  checkedIn: number;
  revenueCents: number;
  refunded: number;
};

export async function getEventDashboardCounts(eventId: string): Promise<EventDashboardCounts> {
  const result = await query<{
    confirmed: string;
    pending: string;
    checked_in: string;
    revenue_cents: string;
    refunded: string;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'confirmed')::text AS confirmed,
       COUNT(*) FILTER (WHERE status = 'pending')::text AS pending,
       COUNT(*) FILTER (WHERE checked_in = true)::text AS checked_in,
       COALESCE(SUM(price_cents) FILTER (WHERE status = 'confirmed'), 0)::text AS revenue_cents,
       COUNT(*) FILTER (WHERE status = 'refunded')::text AS refunded
     FROM tickets
     WHERE event_id = $1`,
    [eventId],
  );
  const row = result.rows[0];
  return {
    confirmed: Number(row?.confirmed ?? 0),
    pending: Number(row?.pending ?? 0),
    checkedIn: Number(row?.checked_in ?? 0),
    revenueCents: Number(row?.revenue_cents ?? 0),
    refunded: Number(row?.refunded ?? 0),
  };
}
