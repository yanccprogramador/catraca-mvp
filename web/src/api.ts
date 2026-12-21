export const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3080";

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  role: "participant" | "organizer";
};

export type SessionUser = PublicUser;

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
  status: "draft" | "published" | "cancelled";
};

export type CheckInResponse = {
  result: "granted" | "already_used" | "not_confirmed" | "event_cancelled" | "invalid";
  message: string;
  allowed: boolean;
};

export type EventDashboard = {
  confirmed: number;
  pending: number;
  checkedIn: number;
  availableSeats: number;
  revenueCents: number;
  refunded: number;
};

async function parseBody(response: Response) {
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  const body = await parseBody(response);
  return { response, body };
}

export async function fetchMe(): Promise<PublicUser | null> {
  const { response, body } = await apiFetch("/api/auth/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("falha ao ler sessão");
  return (body.user ?? body) as PublicUser;
}
