export type Role = "participant" | "organizer";
export type UserRole = Role;

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

export type SessionUser = PublicUser;

export type UserRecord = PublicUser & {
  passwordHash: string;
};

export type EventStatus = "draft" | "published" | "cancelled";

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
  availableSeats: number;
};

export type OrganizerEvent = PublicEvent & {
  status: EventStatus;
};
