export type UserRole = "participant" | "organizer";

export type EventStatus = "draft" | "published" | "cancelled";

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

export type EventRecord = {
  id: string;
  organizerId: number;
  name: string;
  startsAt: Date;
  location: string;
  capacity: number;
  priceCents: number;
  status: EventStatus;
};

export type PublicEvent = {
  id: string;
  name: string;
  startsAt: string;
  location: string;
  capacity: number;
  priceCents: number;
};

export type OrganizerEvent = PublicEvent & {
  status: EventStatus;
};
