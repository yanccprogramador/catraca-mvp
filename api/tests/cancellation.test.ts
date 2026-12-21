import assert from "node:assert/strict";
import test from "node:test";
import { seed } from "../src/seed.js";
import { buildApp } from "../src/app.js";
import { query } from "../src/db.js";
import { applyGatewayDecision } from "../src/repositories/ticketRepository.js";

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

function eventPayload(capacity = 5) {
  return {
    name: `Cancelável ${Date.now()}-${Math.random()}`,
    startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    location: "Sala",
    capacity,
    price: 25,
  };
}

async function createDraft(app: App, organizerSession: string, capacity = 5) {
  const created = await app.inject({
    method: "POST",
    url: "/api/organizer/events",
    cookies: { catraca_session: organizerSession },
    payload: eventPayload(capacity),
  });
  assert.equal(created.statusCode, 201);
  return created.json().event.id as string;
}

async function publishEvent(app: App, organizerSession: string, capacity = 5) {
  const id = await createDraft(app, organizerSession, capacity);
  const published = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${id}/publish`,
    cookies: { catraca_session: organizerSession },
  });
  assert.equal(published.statusCode, 200);
  return id;
}

async function buy(app: App, participantSession: string, eventId: string, cardNumber: string) {
  return app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    cookies: { catraca_session: participantSession },
    payload: { cardNumber },
  });
}

async function ticketStatus(app: App, participantSession: string, ticketId: string) {
  const response = await app.inject({
    method: "GET",
    url: `/api/me/tickets/${ticketId}`,
    cookies: { catraca_session: participantSession },
  });
  assert.equal(response.statusCode, 200);
  return response.json().ticket.status as string;
}

async function waitForStatus(
  app: App,
  participantSession: string,
  ticketId: string,
  expected: string,
  timeoutMs = 2_000,
) {
  const deadline = Date.now() + timeoutMs;
  let status = await ticketStatus(app, participantSession, ticketId);
  while (status !== expected && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    status = await ticketStatus(app, participantSession, ticketId);
  }
  return status;
}

test("cancelamento tira o evento da venda, estorna confirmado, cancela pendente e ignora gateway tardio", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await publishEvent(app, organizer, 5);

  const confirmedPurchase = await buy(app, participant, eventId, "4111111111110001");
  assert.equal(confirmedPurchase.statusCode, 202);
  const confirmedId = confirmedPurchase.json().ticket.id as string;
  assert.equal(await waitForStatus(app, participant, confirmedId, "confirmed"), "confirmed");

  delete process.env.GATEWAY_FAST;
  const slowPurchase = await buy(app, participant, eventId, "4111111111110003");
  process.env.GATEWAY_FAST = "1";
  assert.equal(slowPurchase.statusCode, 202);
  const slowId = slowPurchase.json().ticket.id as string;
  assert.equal(await ticketStatus(app, participant, slowId), "pending");

  const foreign = await login(app, "org-b@catraca.local", "senha-b");
  const foreignCancel = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/cancel`,
    cookies: { catraca_session: foreign },
  });
  assert.equal(foreignCancel.statusCode, 404);

  const participantCancel = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/cancel`,
    cookies: { catraca_session: participant },
  });
  assert.equal(participantCancel.statusCode, 403);

  const startedAt = Date.now();
  const cancelled = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/cancel`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(cancelled.statusCode, 200);
  const body = cancelled.json();
  assert.equal(body.event.status, "cancelled");
  assert.equal(body.event.availableSeats, 0);
  assert.equal(body.refundedTickets, 1);
  assert.equal(body.cancelledTickets, 1);

  assert.equal(await ticketStatus(app, participant, confirmedId), "refunded");
  assert.equal(await ticketStatus(app, participant, slowId), "cancelled");
  assert.ok(Date.now() - startedAt < 10_000);

  await applyGatewayDecision(slowId, "confirmed");
  assert.equal(await ticketStatus(app, participant, slowId), "cancelled");
  assert.equal(await ticketStatus(app, participant, confirmedId), "refunded");

  const storefront = await app.inject({ method: "GET", url: "/api/events" });
  assert.equal(
    storefront.json().events.some((item: { id: string }) => item.id === eventId),
    false,
  );

  const purchaseAfter = await buy(app, participant, eventId, "4111111111110001");
  assert.equal(purchaseAfter.statusCode, 404);
  assert.equal(purchaseAfter.json().error, "event_not_available");

  const occupied = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM tickets WHERE event_id = $1 AND status IN ('pending', 'confirmed')`,
    [eventId],
  );
  assert.equal(occupied.rows[0].count, "0");

  const organizerView = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${eventId}`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(organizerView.json().event.status, "cancelled");
  assert.equal(organizerView.json().event.availableSeats, 0);

  await app.close();
});

test("evento cancelado não volta a ser editável nem publicável e rascunho não é cancelado", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");

  const draftId = await createDraft(app, organizer);
  const draftCancel = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${draftId}/cancel`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(draftCancel.statusCode, 409);
  const draft = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${draftId}`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(draft.json().event.status, "draft");

  const eventId = await publishEvent(app, organizer);
  const cancelled = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/cancel`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(cancelled.statusCode, 200);

  const edit = await app.inject({
    method: "PATCH",
    url: `/api/organizer/events/${eventId}`,
    cookies: { catraca_session: organizer },
    payload: eventPayload(10),
  });
  assert.equal(edit.statusCode, 409);

  const republish = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/publish`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(republish.statusCode, 409);

  const again = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/cancel`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(again.statusCode, 409);

  const after = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${eventId}`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(after.json().event.status, "cancelled");

  await app.close();
});
