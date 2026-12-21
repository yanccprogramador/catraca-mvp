import { randomBytes } from "node:crypto";
import { HttpError } from "../httpError.js";
import {
  findEventById,
  insertEvent,
  listEventsByOrganizer,
  listPublishedEvents,
  updateEvent,
} from "../repositories/eventRepository.js";
import { countOccupiedSeats } from "../repositories/ticketRepository.js";
import { availableSeatsFor } from "./purchaseService.js";
import type { EventRecord, OrganizerEvent, PublicEvent, SessionUser } from "../types.js";

export type EventInput = {
  name: string;
  startsAt: Date;
  location: string;
  capacity: number;
  priceCents: number;
};

function toPublicEvent(event: EventRecord, availableSeats: number): PublicEvent {
  return {
    id: event.id,
    name: event.name,
    startsAt: event.startsAt.toISOString(),
    location: event.location,
    capacity: event.capacity,
    priceCents: event.priceCents,
    availableSeats,
  };
}

async function toOrganizerEvent(event: EventRecord): Promise<OrganizerEvent> {
  const availableSeats = event.status === "cancelled" ? 0 : await availableSeatsFor(event.id);
  return { ...toPublicEvent(event, availableSeats), status: event.status };
}

function assertFutureStart(startsAt: Date): void {
  if (startsAt.getTime() <= Date.now()) {
    throw new HttpError(422, "invalid_event");
  }
}

function newEventId(): string {
  return `evt_${randomBytes(8).toString("hex")}`;
}

async function requireOwnedEvent(organizer: SessionUser, eventId: string): Promise<EventRecord> {
  const event = await findEventById(eventId);
  if (!event || event.organizerId !== organizer.id) {
    throw new HttpError(404, "not_found");
  }
  return event;
}

export async function createEvent(organizer: SessionUser, input: EventInput): Promise<OrganizerEvent> {
  assertFutureStart(input.startsAt);
  const created = await insertEvent({
    id: newEventId(),
    organizerId: organizer.id,
    name: input.name,
    startsAt: input.startsAt,
    location: input.location,
    capacity: input.capacity,
    priceCents: input.priceCents,
    status: "draft",
  });
  return toOrganizerEvent(created);
}

export async function listStorefrontEvents(): Promise<PublicEvent[]> {
  const events = await listPublishedEvents();
  return Promise.all(
    events.map(async (event) => toPublicEvent(event, await availableSeatsFor(event.id))),
  );
}

export async function listOwnEvents(organizer: SessionUser): Promise<OrganizerEvent[]> {
  const events = await listEventsByOrganizer(organizer.id);
  return Promise.all(events.map(toOrganizerEvent));
}

export async function getOwnEvent(organizer: SessionUser, eventId: string): Promise<OrganizerEvent> {
  const event = await requireOwnedEvent(organizer, eventId);
  return toOrganizerEvent(event);
}

export async function editOwnEvent(
  organizer: SessionUser,
  eventId: string,
  input: EventInput,
): Promise<OrganizerEvent> {
  const event = await requireOwnedEvent(organizer, eventId);
  if (event.status === "cancelled") {
    throw new HttpError(422, "invalid_event");
  }
  assertFutureStart(input.startsAt);
  const occupied = await countOccupiedSeats(event.id);
  if (input.capacity < occupied) {
    throw new HttpError(422, "invalid_event");
  }
  const updated = await updateEvent({
    ...event,
    name: input.name,
    startsAt: input.startsAt,
    location: input.location,
    capacity: input.capacity,
    priceCents: input.priceCents,
  });
  return toOrganizerEvent(updated);
}

export async function publishOwnEvent(organizer: SessionUser, eventId: string): Promise<OrganizerEvent> {
  const event = await requireOwnedEvent(organizer, eventId);
  if (event.status !== "draft") {
    throw new HttpError(422, "invalid_event");
  }
  const published = await updateEvent({ ...event, status: "published" });
  return toOrganizerEvent(published);
}
