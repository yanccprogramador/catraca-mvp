import { randomBytes } from "node:crypto";
import { withTransaction } from "../db.js";
import { HttpError } from "../httpError.js";
import { findEventById } from "../repositories/eventRepository.js";
import {
  countOccupiedSeats,
  insertTicket,
  listTicketsByParticipant,
} from "../repositories/ticketRepository.js";
import { scheduleGatewayDecision } from "./gatewayService.js";
import type { SessionUser } from "../types.js";

function newTicketId(): string {
  return `tkt_${randomBytes(8).toString("hex")}`;
}

function newTicketCode(): string {
  return randomBytes(6).toString("hex").toUpperCase();
}

export function normalizeCardNumber(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\s+/g, "");
  if (!/^\d{16}$/.test(digits)) return null;
  return digits;
}

export async function purchaseStorefrontTicket(
  participant: SessionUser,
  eventId: string,
  cardNumber: unknown,
) {
  if (participant.role !== "participant") {
    throw new HttpError(403, "forbidden");
  }
  const card = normalizeCardNumber(cardNumber);
  if (!card) {
    throw new HttpError(422, "invalid_card");
  }

  const ticket = await withTransaction(async (client) => {
    const locked = await client.query<{
      id: string;
      status: string;
      capacity: number;
      price_cents: number;
    }>(`SELECT id, status, capacity, price_cents FROM events WHERE id = $1 FOR UPDATE`, [eventId]);
    const event = locked.rows[0];
    if (!event || event.status !== "published") {
      throw new HttpError(404, "event_not_available");
    }
    const occupied = await countOccupiedSeats(event.id, client);
    if (occupied >= event.capacity) {
      throw new HttpError(409, "sold_out");
    }
    return insertTicket(
      {
        id: newTicketId(),
        eventId: event.id,
        channel: "storefront",
        participantId: participant.id,
        buyerEmail: participant.email,
        code: newTicketCode(),
        status: "pending",
        checkedIn: false,
        priceCents: event.price_cents,
        createdAt: new Date(),
      },
      client,
    );
  });

  scheduleGatewayDecision(ticket.id, card);
  return ticket;
}

export async function listParticipantTickets(participant: SessionUser) {
  if (participant.role !== "participant") {
    throw new HttpError(403, "forbidden");
  }
  const tickets = await listTicketsByParticipant(participant.id);
  return tickets.map((ticket) => ({
    id: ticket.id,
    eventId: ticket.eventId,
    eventName: ticket.eventName,
    status: ticket.status,
    code: ticket.code,
    checkedIn: ticket.checkedIn,
  }));
}

export async function availableSeatsFor(eventId: string): Promise<number> {
  const event = await findEventById(eventId);
  if (!event || event.status === "cancelled") return 0;
  const occupied = await countOccupiedSeats(eventId);
  return Math.max(0, event.capacity - occupied);
}
