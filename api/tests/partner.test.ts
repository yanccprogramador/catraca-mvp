import assert from "node:assert/strict";
import test from "node:test";
import { seed } from "../src/seed.js";
import { buildApp } from "../src/app.js";
import { query } from "../src/db.js";

process.env.DATABASE_URL ??= "postgres://catraca:catraca@localhost:5433/catraca";
process.env.GATEWAY_FAST = "1";

type App = Awaited<ReturnType<typeof buildApp>>;

const KEY = { "x-api-key": "catraca-partner-key" };
const VALID_BODY = { buyerEmail: "ana@example.com", cardNumber: "4000000000000001" };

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

async function createEvent(app: App, organizerSession: string, capacity: number, publish: boolean) {
  const created = await app.inject({
    method: "POST",
    url: "/api/organizer/events",
    cookies: { catraca_session: organizerSession },
    payload: {
      name: `Parceiro ${Date.now()}-${Math.random()}`,
      startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      location: "Porão",
      capacity,
      price: 100,
    },
  });
  assert.equal(created.statusCode, 201);
  const id = created.json().event.id as string;
  if (publish) {
    const published = await app.inject({
      method: "POST",
      url: `/api/organizer/events/${id}/publish`,
      cookies: { catraca_session: organizerSession },
    });
    assert.equal(published.statusCode, 200);
  }
  return id;
}

function partnerBuy(app: App, eventId: string, payload: unknown = VALID_BODY) {
  return app.inject({
    method: "POST",
    url: `/api/partner/events/${eventId}/purchases`,
    headers: KEY,
    payload: payload as Record<string, unknown>,
  });
}

async function partnerListed(app: App, eventId: string) {
  const response = await app.inject({ method: "GET", url: "/api/partner/events", headers: KEY });
  assert.equal(response.statusCode, 200);
  return (response.json() as Array<Record<string, unknown>>).find((item) => item.id === eventId);
}

async function storefrontListed(app: App, eventId: string) {
  const response = await app.inject({ method: "GET", url: "/api/events" });
  return (response.json().events as Array<Record<string, unknown>>).find((item) => item.id === eventId);
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("F05-I1: as três rotas sem chave ou com chave errada respondem 401 unauthorized", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const eventId = await createEvent(app, organizer, 3, true);

  const routes = [
    { method: "GET" as const, url: "/api/partner/events" },
    { method: "POST" as const, url: `/api/partner/events/${eventId}/purchases`, payload: VALID_BODY },
    { method: "POST" as const, url: "/api/partner/events/evt_inexistente/purchases", payload: {} },
    { method: "GET" as const, url: "/api/partner/tickets/tkt_inexistente" },
  ];
  for (const route of routes) {
    for (const headers of [{}, { "x-api-key": "chave-errada" }, { "x-api-key": "" }]) {
      const response = await app.inject({ ...route, headers });
      assert.equal(response.statusCode, 401, `${route.method} ${route.url}`);
      assert.deepEqual(response.json(), { error: "unauthorized" });
    }
  }

  const malformed = await app.inject({
    method: "POST",
    url: `/api/partner/events/${eventId}/purchases`,
    headers: { "content-type": "application/json" },
    payload: "{quebrado",
  });
  assert.equal(malformed.statusCode, 401);
  assert.deepEqual(malformed.json(), { error: "unauthorized" });

  const tickets = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM tickets WHERE event_id = $1`,
    [eventId],
  );
  assert.equal(tickets.rows[0].count, "0");

  await app.close();
});

test("F05-I2 e F05-I5: listagem traz publicado com priceCents e availableSeats e omite rascunho", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const draftId = await createEvent(app, organizer, 4, false);

  assert.equal(await partnerListed(app, draftId), undefined);

  const published = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${draftId}/publish`,
    cookies: { catraca_session: organizer },
  });
  assert.equal(published.statusCode, 200);

  const listed = await partnerListed(app, draftId);
  assert.ok(listed);
  assert.deepEqual(Object.keys(listed).sort(), ["availableSeats", "id", "name", "priceCents", "startsAt"]);
  assert.equal(listed.priceCents, 10000);
  assert.equal(listed.availableSeats, 4);
  assert.equal(typeof listed.name, "string");
  assert.ok(!Number.isNaN(new Date(String(listed.startsAt)).getTime()));

  await query(`UPDATE events SET status = 'cancelled' WHERE id = $1`, [draftId]);
  assert.equal(await partnerListed(app, draftId), undefined);

  await app.close();
});

test("F05-I3: compra válida responde 202 pending sem vínculo com participante", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const eventId = await createEvent(app, organizer, 3, true);

  const response = await partnerBuy(app, eventId);
  assert.equal(response.statusCode, 202);
  const body = response.json();
  assert.deepEqual(Object.keys(body).sort(), ["code", "status", "ticketId"]);
  assert.equal(body.status, "pending");
  assert.equal(typeof body.ticketId, "string");
  assert.equal(typeof body.code, "string");

  const stored = await query<{ channel: string; participant_id: number | null; buyer_email: string; price_cents: number }>(
    `SELECT channel, participant_id, buyer_email, price_cents FROM tickets WHERE id = $1`,
    [body.ticketId],
  );
  assert.equal(stored.rows[0].channel, "partner");
  assert.equal(stored.rows[0].participant_id, null);
  assert.equal(stored.rows[0].buyer_email, "ana@example.com");
  assert.equal(stored.rows[0].price_cents, 10000);

  await app.close();
});

test("F05-I3: corpo inválido responde 422 invalid_request antes de 404 e 409", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const draftId = await createEvent(app, organizer, 1, false);
  const soldOutId = await createEvent(app, organizer, 1, true);
  const cancelledId = await createEvent(app, organizer, 1, true);
  await query(`UPDATE events SET status = 'cancelled' WHERE id = $1`, [cancelledId]);
  assert.equal((await partnerBuy(app, soldOutId)).statusCode, 202);

  const invalidBodies: unknown[] = [
    {},
    { cardNumber: "4000000000000001" },
    { buyerEmail: "ana@example.com" },
    { buyerEmail: "ana-sem-arroba", cardNumber: "4000000000000001" },
    { buyerEmail: "ana@", cardNumber: "4000000000000001" },
    { buyerEmail: 42, cardNumber: "4000000000000001" },
    { buyerEmail: "ana@example.com", cardNumber: "400000000000001" },
    { buyerEmail: "ana@example.com", cardNumber: "40000000000000011" },
    { buyerEmail: "ana@example.com", cardNumber: "40000000000000a1" },
    { buyerEmail: "ana@example.com", cardNumber: 4000000000000001 },
  ];
  const targets = [soldOutId, draftId, cancelledId, "evt_inexistente"];
  for (const target of targets) {
    for (const payload of invalidBodies) {
      const response = await partnerBuy(app, target, payload);
      assert.equal(response.statusCode, 422, `${target} ${JSON.stringify(payload)}`);
      assert.deepEqual(response.json(), { error: "invalid_request" });
    }
    const malformed = await app.inject({
      method: "POST",
      url: `/api/partner/events/${target}/purchases`,
      headers: { ...KEY, "content-type": "application/json" },
      payload: "{quebrado",
    });
    assert.equal(malformed.statusCode, 422);
    assert.deepEqual(malformed.json(), { error: "invalid_request" });
    const empty = await app.inject({
      method: "POST",
      url: `/api/partner/events/${target}/purchases`,
      headers: KEY,
    });
    assert.equal(empty.statusCode, 422);
    assert.deepEqual(empty.json(), { error: "invalid_request" });
  }

  const count = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM tickets WHERE event_id = ANY($1)`,
    [[draftId, soldOutId, cancelledId]],
  );
  assert.equal(count.rows[0].count, "1");

  await app.close();
});

test("F05-I3: evento inexistente, rascunho ou cancelado responde 404 antes de 409", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const draftId = await createEvent(app, organizer, 1, false);
  const cancelledId = await createEvent(app, organizer, 1, true);
  assert.equal((await partnerBuy(app, cancelledId)).statusCode, 202);
  await query(`UPDATE events SET status = 'cancelled' WHERE id = $1`, [cancelledId]);

  for (const target of ["evt_inexistente", draftId, cancelledId]) {
    const response = await partnerBuy(app, target);
    assert.equal(response.statusCode, 404, target);
    assert.deepEqual(response.json(), { error: "event_not_available" });
  }

  await app.close();
});

test("F05-I3: sem vaga responde 409 sold_out", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const eventId = await createEvent(app, organizer, 2, true);

  assert.equal((await partnerBuy(app, eventId)).statusCode, 202);
  assert.equal((await partnerBuy(app, eventId)).statusCode, 202);
  const refused = await partnerBuy(app, eventId);
  assert.equal(refused.statusCode, 409);
  assert.deepEqual(refused.json(), { error: "sold_out" });

  await app.close();
});

test("F05-I4: consulta de ingresso devolve status e checkedIn de qualquer canal; inexistente é 404", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await createEvent(app, organizer, 5, true);

  const partner = (await partnerBuy(app, eventId)).json();
  const partnerTicket = await app.inject({
    method: "GET",
    url: `/api/partner/tickets/${partner.ticketId}`,
    headers: KEY,
  });
  assert.equal(partnerTicket.statusCode, 200);
  assert.deepEqual(partnerTicket.json(), {
    ticketId: partner.ticketId,
    code: partner.code,
    eventId,
    status: "pending",
    checkedIn: false,
  });

  const storefront = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    cookies: { catraca_session: participant },
    payload: { cardNumber: "4000000000000001" },
  });
  assert.equal(storefront.statusCode, 202);
  const storefrontId = storefront.json().ticket.id as string;
  await query(`UPDATE tickets SET checked_in = true WHERE id = $1`, [storefrontId]);
  const storefrontTicket = await app.inject({
    method: "GET",
    url: `/api/partner/tickets/${storefrontId}`,
    headers: KEY,
  });
  assert.equal(storefrontTicket.statusCode, 200);
  assert.equal(storefrontTicket.json().eventId, eventId);
  assert.equal(storefrontTicket.json().code, storefront.json().ticket.code);
  assert.equal(storefrontTicket.json().checkedIn, true);

  const missing = await app.inject({
    method: "GET",
    url: "/api/partner/tickets/tkt_inexistente",
    headers: KEY,
  });
  assert.equal(missing.statusCode, 404);
  assert.deepEqual(missing.json(), { error: "ticket_not_found" });

  await app.close();
});

test("F05-I6: compra pela API ocupa a mesma vaga da vitrine e acompanha o gateway", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");
  const eventId = await createEvent(app, organizer, 3, true);

  const approved = (await partnerBuy(app, eventId, { buyerEmail: "a@example.com", cardNumber: "4000000000000001" })).json();
  const declined = (await partnerBuy(app, eventId, { buyerEmail: "b@example.com", cardNumber: "4000000000000002" })).json();
  assert.equal((await partnerListed(app, eventId))?.availableSeats, 1);
  assert.equal((await storefrontListed(app, eventId))?.availableSeats, 1);

  const lastSeat = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    cookies: { catraca_session: participant },
    payload: { cardNumber: "4000000000000001" },
  });
  assert.equal(lastSeat.statusCode, 202);
  assert.equal((await partnerBuy(app, eventId)).statusCode, 409);
  assert.equal((await partnerListed(app, eventId))?.availableSeats, 0);

  await wait(120);
  const statusOf = async (ticketId: string) =>
    (await app.inject({ method: "GET", url: `/api/partner/tickets/${ticketId}`, headers: KEY })).json().status;
  assert.equal(await statusOf(approved.ticketId), "confirmed");
  assert.equal(await statusOf(declined.ticketId), "declined");
  assert.equal((await partnerListed(app, eventId))?.availableSeats, 1);
  assert.equal((await storefrontListed(app, eventId))?.availableSeats, 1);

  await app.close();
});

test("F05-I6: rajada mista de vitrine e parceiro em lotação 5 aceita exatamente 5", async () => {
  await seed();
  const app = await buildApp();
  const organizer = await login(app, "org-a@catraca.local", "senha-a");
  const participant = await login(app, "participante@catraca.local", "senha-p");

  for (let round = 0; round < 2; round += 1) {
    const eventId = await createEvent(app, organizer, 5, true);
    const responses = await Promise.all(
      Array.from({ length: 30 }, (_, index) =>
        index % 2 === 0
          ? partnerBuy(app, eventId, { buyerEmail: `p${index}@example.com`, cardNumber: "4000000000000001" })
          : app.inject({
              method: "POST",
              url: `/api/events/${eventId}/purchases`,
              cookies: { catraca_session: participant },
              payload: { cardNumber: "4000000000000001" },
            }),
      ),
    );
    assert.equal(responses.filter((response) => response.statusCode === 202).length, 5);
    assert.equal(responses.filter((response) => response.statusCode === 409).length, 25);
    const occupied = await query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM tickets WHERE event_id = $1`,
      [eventId],
    );
    assert.equal(occupied.rows[0].count, "5");
  }

  await app.close();
});
