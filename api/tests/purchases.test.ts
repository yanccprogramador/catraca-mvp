import assert from "node:assert/strict";
import test from "node:test";
import { seed } from "../src/seed.js";
import { buildApp } from "../src/app.js";
import { query } from "../src/db.js";

process.env.DATABASE_URL ??= "postgres://catraca:catraca@localhost:5433/catraca";
process.env.GATEWAY_FAST = "1";

function cookieFrom(response: { headers: Record<string, unknown> }): string {
  const raw = response.headers["set-cookie"];
  const header = Array.isArray(raw) ? raw.join(";") : String(raw ?? "");
  const match = header.match(/catraca_session=([^;]+)/);
  assert.ok(match?.[1]);
  return match[1];
}

async function login(app: Awaited<ReturnType<typeof buildApp>>, email: string, password: string) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email, password },
  });
  assert.equal(response.statusCode, 200);
  return cookieFrom(response);
}

async function publishEvent(
  app: Awaited<ReturnType<typeof buildApp>>,
  organizerSession: string,
  capacity: number,
) {
  const created = await app.inject({
    method: "POST",
    url: "/api/organizer/events",
    cookies: { catraca_session: organizerSession },
    payload: {
      name: `Venda ${Date.now()}-${Math.random()}`,
      startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      location: "Sala",
      capacity,
      price: 25,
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

test("cartão inválido não cria ingresso e recusa do gateway libera vaga", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await publishEvent(app, organizer, 2);

  const invalid = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    cookies: { catraca_session: participant },
    payload: { cardNumber: "411111111111000" },
  });
  assert.equal(invalid.statusCode, 422);
  const afterInvalid = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM tickets WHERE event_id = $1`,
    [eventId],
  );
  assert.equal(afterInvalid.rows[0].count, "0");

  const visitor = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    payload: { cardNumber: "4111111111110001" },
  });
  assert.equal(visitor.statusCode, 401);

  const declined = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    cookies: { catraca_session: participant },
    payload: { cardNumber: "4111111111110002" },
  });
  assert.equal(declined.statusCode, 202);
  assert.equal(declined.json().ticket.status, "pending");

  await new Promise((resolve) => setTimeout(resolve, 80));
  const ticket = await app.inject({
    method: "GET",
    url: `/api/me/tickets/${declined.json().ticket.id}`,
    cookies: { catraca_session: participant },
  });
  assert.equal(ticket.json().ticket.status, "declined");

  const storefront = await app.inject({ method: "GET", url: "/api/events" });
  const listed = storefront.json().events.find((item: { id: string }) => item.id === eventId);
  assert.equal(listed.availableSeats, 2);

  await app.close();
});

test("rajada de 30 compras em lotação 5 aceita exatamente 5", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");

  for (let round = 0; round < 2; round += 1) {
    const eventId = await publishEvent(app, organizer, 5);
    const responses = await Promise.all(
      Array.from({ length: 30 }, () =>
        app.inject({
          method: "POST",
          url: `/api/events/${eventId}/purchases`,
          cookies: { catraca_session: participant },
          payload: { cardNumber: "4111111111110001" },
        }),
      ),
    );
    const accepted = responses.filter((response) => response.statusCode === 202);
    const refused = responses.filter((response) => response.statusCode === 409);
    assert.equal(accepted.length, 5);
    assert.equal(refused.length, 25);
  }

  await app.close();
});
