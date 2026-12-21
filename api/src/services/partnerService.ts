import { HttpError } from "../httpError.js";
import { findTicketById } from "../repositories/ticketRepository.js";
import { listStorefrontEvents } from "./eventService.js";
import { purchasePartnerTicket } from "./purchaseService.js";

export type PartnerEvent = {
  id: string;
  name: string;
  startsAt: string;
  priceCents: number;
  availableSeats: number;
};

export type PartnerPurchase = {
  ticketId: string;
  code: string;
  status: "pending";
};

export type PartnerTicket = {
  ticketId: string;
  code: string;
  eventId: string;
  status: string;
  checkedIn: boolean;
};

export async function listPartnerEvents(): Promise<PartnerEvent[]> {
  const events = await listStorefrontEvents();
  return events.map((event) => ({
    id: event.id,
    name: event.name,
    startsAt: event.startsAt,
    priceCents: event.priceCents,
    availableSeats: event.availableSeats,
  }));
}

export async function buyPartnerTicket(eventId: string, body: unknown): Promise<PartnerPurchase> {
  const ticket = await purchasePartnerTicket(eventId, body);
  return { ticketId: ticket.id, code: ticket.code, status: "pending" };
}

export async function getPartnerTicket(ticketId: string): Promise<PartnerTicket> {
  const ticket = await findTicketById(ticketId);
  if (!ticket) {
    throw new HttpError(404, "ticket_not_found");
  }
  return {
    ticketId: ticket.id,
    code: ticket.code,
    eventId: ticket.eventId,
    status: ticket.status,
    checkedIn: ticket.checkedIn,
  };
}
