import { HttpError } from "../httpError.js";
import { findEventById } from "../repositories/eventRepository.js";
import { getEventDashboardCounts } from "../repositories/ticketRepository.js";
import type { SessionUser } from "../types.js";

export type EventDashboard = {
  confirmed: number;
  pending: number;
  checkedIn: number;
  availableSeats: number;
  revenueCents: number;
  refunded: number;
};

export async function getOrganizerEventDashboard(
  organizer: SessionUser,
  eventId: string,
): Promise<EventDashboard> {
  const event = await findEventById(eventId);
  if (!event || event.organizerId !== organizer.id) {
    throw new HttpError(404, "not_found");
  }

  const counts = await getEventDashboardCounts(event.id);
  const availableSeats =
    event.status === "cancelled"
      ? 0
      : Math.max(0, event.capacity - (counts.confirmed + counts.pending));

  return {
    confirmed: counts.confirmed,
    pending: counts.pending,
    checkedIn: counts.checkedIn,
    availableSeats,
    revenueCents: counts.revenueCents,
    refunded: counts.refunded,
  };
}
