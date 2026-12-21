import { listEventsByOrganizer } from "../repositories/eventRepository.js";
import type { PublicUser } from "../types.js";

export class AccessError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function listOrganizerEvents(user: PublicUser | null) {
  if (!user || user.role !== "organizer") {
    throw new AccessError(403, "acesso recusado");
  }
  return listEventsByOrganizer(user.id);
}
