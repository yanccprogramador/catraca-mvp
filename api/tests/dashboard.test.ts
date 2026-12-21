import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "../src/app.js";
import { seed } from "../src/seed.js";

const PARTNER_KEY = process.env.PARTNER_API_KEY ?? "catraca-partner-key";

async function loginAs(app: Awaited<ReturnType<typeof buildApp>>, email: string, password: string) {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email, password },
  });
  assert.equal(res.statusCode, 200);
  return res.headers["set-cookie"] as string;
}

async function waitForTicketStatus(
  app: Awaited<ReturnType<typeof buildApp>>,
  ticketId: string,
  expected: string,
) {
  for (let i = 0; i < 40; i++) {
    const res = await app.inject({
      method: "GET",
      url: `/api/partner/tickets/${ticketId}`,
      headers: { "x-api-key": PARTNER_KEY },
    });
    if (res.statusCode === 200 && res.json().status === expected) {
      return res.json();
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`ticket ${ticketId} did not reach status ${expected}`);
}

test("F08: painel soma vitrine e API, preserva preço da compra (R$ 350,00), conta check-in e zera após cancelamento", async () => {
  process.env.GATEWAY_FAST = "1";
  await seed();
  const app = await buildApp();

  const orgACookie = await loginAs(app, "org-a@catraca.local", "senha-a");
  const orgBCookie = await loginAs(app, "org-b@catraca.local", "senha-b");
  const partCookie = await loginAs(app, "participante@catraca.local", "senha-p");

  const startsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const createRes = await app.inject({
    method: "POST",
    url: "/api/organizer/events",
    headers: { cookie: orgACookie },
    payload: {
      name: "Evento Painel F08",
      startsAt,
      location: "Auditório Central",
      capacity: 10,
      price: 100,
    },
  });
  assert.equal(createRes.statusCode, 201);
  const eventId = createRes.json().event.id as string;

  const pubRes = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/publish`,
    headers: { cookie: orgACookie },
  });
  assert.equal(pubRes.statusCode, 200);

  // R13: outro organizador recebe 404, participante recebe 403
  const forbiddenOrgB = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${eventId}/dashboard`,
    headers: { cookie: orgBCookie },
  });
  assert.equal(forbiddenOrgB.statusCode, 404);

  const forbiddenPart = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${eventId}/dashboard`,
    headers: { cookie: partCookie },
  });
  assert.equal(forbiddenPart.statusCode, 403);

  // 1ª compra a R$ 100 pela vitrine
  const buy1 = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    headers: { cookie: partCookie },
    payload: { cardNumber: "4111111111110001" },
  });
  assert.equal(buy1.statusCode, 202);
  const t1 = buy1.json().ticket;

  // 2ª compra a R$ 100 pela API de parceiros (F08-I3)
  const buy2 = await app.inject({
    method: "POST",
    url: `/api/partner/events/${eventId}/purchases`,
    headers: { "x-api-key": PARTNER_KEY },
    payload: { buyerEmail: "parceiro@example.com", cardNumber: "4111111111110001" },
  });
  assert.equal(buy2.statusCode, 202);
  const t2 = buy2.json();

  await waitForTicketStatus(app, t1.id, "confirmed");
  await waitForTicketStatus(app, t2.ticketId, "confirmed");

  // Muda preço para R$ 150,00
  const editRes = await app.inject({
    method: "PATCH",
    url: `/api/organizer/events/${eventId}`,
    headers: { cookie: orgACookie },
    payload: {
      name: "Evento Painel F08",
      startsAt,
      location: "Auditório Central",
      capacity: 10,
      price: 150,
    },
  });
  assert.equal(editRes.statusCode, 200);

  // 3ª compra a R$ 150 pela vitrine (F08-I2 -> receita R$ 350,00)
  const buy3 = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    headers: { cookie: partCookie },
    payload: { cardNumber: "4111111111110001" },
  });
  assert.equal(buy3.statusCode, 202);
  const t3 = buy3.json().ticket;
  await waitForTicketStatus(app, t3.id, "confirmed");

  // Compra recusada não entra na receita nem ocupa vaga
  const buyDeclined = await app.inject({
    method: "POST",
    url: `/api/events/${eventId}/purchases`,
    headers: { cookie: partCookie },
    payload: { cardNumber: "4111111111110002" },
  });
  assert.equal(buyDeclined.statusCode, 202);
  await waitForTicketStatus(app, buyDeclined.json().ticket.id, "declined");

  // Check-in do 1º ingresso (F08-I4)
  const checkInRes = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/check-in`,
    headers: { cookie: orgACookie },
    payload: { code: t1.code },
  });
  assert.equal(checkInRes.statusCode, 200);
  assert.equal(checkInRes.json().allowed, true);

  // Confere painel antes do cancelamento
  const dash1 = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${eventId}/dashboard`,
    headers: { cookie: orgACookie },
  });
  assert.equal(dash1.statusCode, 200);
  assert.deepEqual(dash1.json(), {
    confirmed: 3,
    pending: 0,
    checkedIn: 1,
    availableSeats: 7,
    revenueCents: 35000,
    refunded: 0,
  });

  // Cancela evento (F08-I5)
  const cancelRes = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${eventId}/cancel`,
    headers: { cookie: orgACookie },
  });
  assert.equal(cancelRes.statusCode, 200);

  const dash2 = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${eventId}/dashboard`,
    headers: { cookie: orgACookie },
  });
  assert.equal(dash2.statusCode, 200);
  assert.deepEqual(dash2.json(), {
    confirmed: 0,
    pending: 0,
    checkedIn: 1,
    availableSeats: 0,
    revenueCents: 0,
    refunded: 3,
  });

  await app.close();
});
