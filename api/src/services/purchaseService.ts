import { randomBytes } from "node:crypto";
import { withTransaction } from "../db.js";
import { HttpError } from "../httpError.js";
import { findEventById } from "../repositories/eventRepository.js";
import {
  countOccupiedSeats,
  insertTicket,
  listTicketsByParticipant,
  type TicketRecord,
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

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeBuyerEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim();
  if (!emailPattern.test(email)) return null;
  return email;
}

type ReservationInput = {
  eventId: string;
  channel: TicketRecord["channel"];
  participantId: number | null;
  buyerEmail: string;
  card: string;
};

async function reserveTicket(input: ReservationInput): Promise<TicketRecord> {
  const ticket = await withTransaction(async (client) => {
    const locked = await client.query<{
      id: string;
      status: string;
      capacity: number;
      price_cents: number;
    }>(`SELECT id, status, capacity, price_cents FROM events WHERE id = $1 FOR UPDATE`, [input.eventId]);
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
        channel: input.channel,
        participantId: input.participantId,
        buyerEmail: input.buyerEmail,
        code: newTicketCode(),
        status: "pending",
        checkedIn: false,
        priceCents: event.price_cents,
        createdAt: new Date(),
      },
      client,
    );
  });

  scheduleGatewayDecision(ticket.id, input.card);
  return ticket;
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
  return reserveTicket({
    eventId,
    channel: "storefront",
    participantId: participant.id,
    buyerEmail: participant.email,
    card,
  });
}

export async function purchasePartnerTicket(eventId: string, body: unknown) {
  const raw = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const buyerEmail = normalizeBuyerEmail(raw.buyerEmail);
  const card = normalizeCardNumber(raw.cardNumber);
  if (!buyerEmail || !card) {
    throw new HttpError(422, "invalid_request");
  }
  return reserveTicket({
    eventId,
    channel: "partner",
    participantId: null,
    buyerEmail,
    card,
  });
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
