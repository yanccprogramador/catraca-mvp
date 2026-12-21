import { withTransaction } from "../db.js";
import { HttpError } from "../httpError.js";
import { findEventByIdForShare } from "../repositories/eventRepository.js";
import { findTicketByCodeForUpdate, markTicketCheckedIn } from "../repositories/ticketRepository.js";
import type { SessionUser } from "../types.js";

export type CheckInResult = "granted" | "already_used" | "not_confirmed" | "event_cancelled" | "invalid";

export const checkInMessages: Record<CheckInResult, string> = {
  invalid: "Ingresso inválido para este evento",
  event_cancelled: "Evento cancelado",
  not_confirmed: "Ingresso não confirmado",
  already_used: "Ingresso já utilizado",
  granted: "Entrada liberada",
};

export type CheckInOutcome = {
  result: CheckInResult;
  message: string;
  allowed: boolean;
};

function outcome(result: CheckInResult): CheckInOutcome {
  return { result, message: checkInMessages[result], allowed: result === "granted" };
}

export function normalizeTicketCode(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export async function checkInTicket(
  organizer: SessionUser,
  eventId: string,
  rawCode: unknown,
): Promise<CheckInOutcome> {
  const code = normalizeTicketCode(rawCode);
  return withTransaction(async (client) => {
    const event = await findEventByIdForShare(eventId, client);
    if (!event || event.organizerId !== organizer.id) {
      throw new HttpError(404, "not_found");
    }
    const ticket = code ? await findTicketByCodeForUpdate(code, client) : null;
    if (!ticket || ticket.eventId !== event.id) {
      return outcome("invalid");
    }
    if (event.status === "cancelled") {
      return outcome("event_cancelled");
    }
    if (ticket.status !== "confirmed") {
      return outcome("not_confirmed");
    }
    if (ticket.checkedIn) {
      return outcome("already_used");
    }
    const marked = await markTicketCheckedIn(ticket.id, client);
    return outcome(marked ? "granted" : "already_used");
  });
}
