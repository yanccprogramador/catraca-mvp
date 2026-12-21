import type { FastifyReply, FastifyRequest } from "fastify";
import { HttpError } from "../httpError.js";
import {
  cancelOwnEvent,
  createEvent,
  editOwnEvent,
  getOwnEvent,
  listOwnEvents,
  listStorefrontEvents,
  publishOwnEvent,
  type EventInput,
} from "../services/eventService.js";
import type { SessionUser } from "../types.js";

function asOrganizer(request: FastifyRequest): SessionUser {
  if (!request.user) {
    throw new HttpError(401, "unauthenticated");
  }
  return request.user;
}

function parsePriceCents(price: unknown): number | null {
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return null;
  }
  const cents = Math.round(price * 100);
  if (cents <= 0) return null;
  return cents;
}

export function parseEventInput(body: unknown): EventInput | null {
  if (!body || typeof body !== "object") return null;
  const raw = body as Record<string, unknown>;
  if (typeof raw.name !== "string" || typeof raw.location !== "string" || typeof raw.startsAt !== "string") {
    return null;
  }
  const name = raw.name.trim();
  const location = raw.location.trim();
  if (!name || !location) return null;
  const startsAt = new Date(raw.startsAt);
  if (Number.isNaN(startsAt.getTime())) return null;
  if (typeof raw.capacity !== "number" || !Number.isInteger(raw.capacity) || raw.capacity < 1) {
    return null;
  }
  const priceCents = parsePriceCents(raw.price);
  if (priceCents === null) return null;
  return { name, startsAt, location, capacity: raw.capacity, priceCents };
}

export function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof HttpError) {
    return reply.code(error.statusCode).send({ error: error.code });
  }
  throw error;
}

export async function listPublicEventsController(_request: FastifyRequest, reply: FastifyReply) {
  const events = await listStorefrontEvents();
  return reply.send({ events });
}

export async function createEventController(request: FastifyRequest, reply: FastifyReply) {
  const input = parseEventInput(request.body);
  if (!input) {
    return reply.code(422).send({ error: "invalid_event" });
  }
  try {
    const event = await createEvent(asOrganizer(request), input);
    return reply.code(201).send({ event });
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function listOrganizerEventsController(request: FastifyRequest, reply: FastifyReply) {
  try {
    const events = await listOwnEvents(asOrganizer(request));
    return reply.send({ events });
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function getOrganizerEventController(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  try {
    const event = await getOwnEvent(asOrganizer(request), id);
    return reply.send({ event });
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function editOrganizerEventController(request: FastifyRequest, reply: FastifyReply) {
  const input = parseEventInput(request.body);
  if (!input) {
    return reply.code(422).send({ error: "invalid_event" });
  }
  const { id } = request.params as { id: string };
  try {
    const event = await editOwnEvent(asOrganizer(request), id, input);
    return reply.send({ event });
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function cancelOrganizerEventController(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  try {
    const result = await cancelOwnEvent(asOrganizer(request), id);
    return reply.send(result);
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function publishOrganizerEventController(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  try {
    const event = await publishOwnEvent(asOrganizer(request), id);
    return reply.send({ event });
  } catch (error) {
    return sendError(reply, error);
  }
}
