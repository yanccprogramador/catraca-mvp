import assert from "node:assert/strict";
import test from "node:test";
import { seed } from "../src/seed.js";
import { buildApp } from "../src/app.js";
import { query } from "../src/db.js";

process.env.DATABASE_URL ??= "postgres://catraca:catraca@localhost:5433/catraca";
process.env.GATEWAY_FAST = "1";

type App = Awaited<ReturnType<typeof buildApp>>;

function cookieFrom(response: { headers: Record<string, unknown> }): string {
  const raw = response.headers["set-cookie"];
  const header = Array.isArray(raw) ? raw.join(";") : String(raw ?? "");
  const match = header.match(/catraca_session=([^;]+)/);
  assert.ok(match?.[1]);
  return match[1];
}

async function login(app: App, email: string, password: string) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email, password },
  });
  assert.equal(response.statusCode, 200);
  return cookieFrom(response);
}

async function publishEvent(app: App, organizerSession: string) {
  const created = await app.inject({
    method: "POST",
    url: "/api/organizer/events",
    cookies: { catraca_session: organizerSession },
    payload: {
      name: `Check-in ${Date.now()}-${Math.random()}`,
      startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      location: "Sala",
      capacity: 10,
      price: 30,
    },
  });
  assert.equal(created.statusCode, 201);
  const id = created.json().event.id as string;
  const published = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${id}/publish`,
    cookies: { catraca_session: organizerSession },
  });
  assert.equal(published.statusCode, 200);
  return id;
}

async function buy(app: App, participantSession: string, eventId: string, cardNumber: string) {
  const response = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    cookies: { catraca_session: participantSession },
    payload: { cardNumber },
  });
  assert.equal(response.statusCode, 202);
  return response.json().ticket as { id: string; code: string };
}

async function waitForStatus(ticketId: string, status: string) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const result = await query<{ status: string }>(`SELECT status FROM tickets WHERE id = $1`, [ticketId]);
    if (result.rows[0]?.status === status) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.fail(`ingresso ${ticketId} não chegou a ${status}`);
}

async function checkIn(app: App, session: string | undefined, eventId: string, code: unknown) {
  return app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/check-in`,
    cookies: session ? { catraca_session: session } : {},
    payload: { code },
  });
}

test("check-in segue R10: liberada, já utilizado, não confirmado e inválido", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await publishEvent(app, organizer);
  const otherEventId = await publishEvent(app, organizer);

  const confirmed = await buy(app, participant, eventId, "4111111111110001");
  const pending = await buy(app, participant, eventId, "4111111111110004");
  const otherEventTicket = await buy(app, participant, otherEventId, "4111111111110001");
  await waitForStatus(confirmed.id, "confirmed");
  await waitForStatus(otherEventTicket.id, "confirmed");

  const first = await checkIn(app, organizer, eventId, confirmed.code);
  assert.equal(first.statusCode, 200);
  assert.equal(first.json().message, "Entrada liberada");
  assert.equal(first.json().allowed, true);

  const second = await checkIn(app, organizer, eventId, confirmed.code);
  assert.equal(second.statusCode, 200);
  assert.equal(second.json().message, "Ingresso já utilizado");
  assert.equal(second.json().allowed, false);

  const stored = await query<{ status: string; checked_in: boolean }>(
    `SELECT status, checked_in FROM tickets WHERE id = $1`,
    [confirmed.id],
  );
  assert.equal(stored.rows[0].status, "confirmed");
  assert.equal(stored.rows[0].checked_in, true);

  const notConfirmed = await checkIn(app, organizer, eventId, pending.code);
  assert.equal(notConfirmed.json().message, "Ingresso não confirmado");

  const unknown = await checkIn(app, organizer, eventId, "NAOEXISTE000");
  assert.equal(unknown.json().message, "Ingresso inválido para este evento");

  const wrongEvent = await checkIn(app, organizer, eventId, otherEventTicket.code);
  assert.equal(wrongEvent.json().message, "Ingresso inválido para este evento");

  const empty = await checkIn(app, organizer, eventId, "");
  assert.equal(empty.json().message, "Ingresso inválido para este evento");

  await app.close();
});

test("check-in duplicado concorrente libera a entrada só uma vez", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await publishEvent(app, organizer);
  const ticket = await buy(app, participant, eventId, "4111111111110001");
  await waitForStatus(ticket.id, "confirmed");

  const responses = await Promise.all(
    Array.from({ length: 10 }, () => checkIn(app, organizer, eventId, ticket.code)),
  );
  const messages = responses.map((response) => response.json().message);
  assert.equal(messages.filter((message) => message === "Entrada liberada").length, 1);
  assert.equal(messages.filter((message) => message === "Ingresso já utilizado").length, 9);

  await app.close();
});

test("evento cancelado responde Evento cancelado depois de validar o código", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await publishEvent(app, organizer);
  const ticket = await buy(app, participant, eventId, "4111111111110001");
  await waitForStatus(ticket.id, "confirmed");

  await query(`UPDATE events SET status = 'cancelled' WHERE id = $1`, [eventId]);

  const cancelled = await checkIn(app, organizer, eventId, ticket.code);
  assert.equal(cancelled.statusCode, 200);
  assert.equal(cancelled.json().message, "Evento cancelado");

  const invalid = await checkIn(app, organizer, eventId, "NAOEXISTE000");
  assert.equal(invalid.json().message, "Ingresso inválido para este evento");

  const stored = await query<{ checked_in: boolean }>(`SELECT checked_in FROM tickets WHERE id = $1`, [ticket.id]);
  assert.equal(stored.rows[0].checked_in, false);

  await app.close();
});

test("check-in exige organizador dono do evento (R13)", async () => {
  await seed();
  const app = await buildApp();
  const organizerA = await login(app, "org-a@catraca.local", "senha-a");
  const organizerB = await login(app, "org-b@catraca.local", "senha-b");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await publishEvent(app, organizerA);
  const ticket = await buy(app, participant, eventId, "4111111111110001");
  await waitForStatus(ticket.id, "confirmed");

  const visitor = await checkIn(app, undefined, eventId, ticket.code);
  assert.equal(visitor.statusCode, 403);

  const asParticipant = await checkIn(app, participant, eventId, ticket.code);
  assert.equal(asParticipant.statusCode, 403);

  const otherOrganizer = await checkIn(app, organizerB, eventId, ticket.code);
  assert.equal(otherOrganizer.statusCode, 404);
  assert.equal(otherOrganizer.json().message, undefined);

  const stored = await query<{ checked_in: boolean }>(`SELECT checked_in FROM tickets WHERE id = $1`, [ticket.id]);
  assert.equal(stored.rows[0].checked_in, false);

  const owner = await checkIn(app, organizerA, eventId, ticket.code);
  assert.equal(owner.json().message, "Entrada liberada");

  await app.close();
});
