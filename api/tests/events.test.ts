import assert from "node:assert/strict";
import test from "node:test";
import { seed } from "../src/seed.js";
import { buildApp } from "../src/app.js";

process.env.DATABASE_URL ??= "postgres://catraca:catraca@localhost:5433/catraca";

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

function futureIso(days = 10) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

test("data passada é rejeitada, rascunho fica oculto e publicação aparece na vitrine", async () => {
  await seed();
  const app = await buildApp();
  const session = await login(app, "org-a@catraca.local", "senha-a");

  const past = await app.inject({
    method: "POST",
    url: "/api/organizer/events",
    cookies: { catraca_session: session },
    payload: {
      name: "Passado",
      startsAt: new Date(Date.now() - 60_000).toISOString(),
      location: "Sala",
      capacity: 10,
      price: 20,
    },
  });
  assert.equal(past.statusCode, 422);

  const created = await app.inject({
    method: "POST",
    url: "/api/organizer/events",
    cookies: { catraca_session: session },
    payload: {
      name: `Show ${Date.now()}`,
      startsAt: futureIso(),
      location: "Sala A",
      capacity: 10,
      price: 25,
    },
  });
  assert.equal(created.statusCode, 201);
  const event = created.json().event;
  assert.equal(event.status, "draft");

  const storefrontDraft = await app.inject({ method: "GET", url: "/api/events" });
  assert.equal(storefrontDraft.statusCode, 200);
  assert.equal(
    storefrontDraft.json().events.some((item: { id: string }) => item.id === event.id),
    false,
  );

  const published = await app.inject({
    method: "POST",
    url: `/api/organizer/events/${event.id}/publish`,
    cookies: { catraca_session: session },
  });
  assert.equal(published.statusCode, 200);
  assert.equal(published.json().event.status, "published");

  const storefrontPublished = await app.inject({ method: "GET", url: "/api/events" });
  assert.equal(
    storefrontPublished.json().events.some((item: { id: string }) => item.id === event.id),
    true,
  );

  const other = await login(app, "org-b@catraca.local", "senha-b");
  const foreign = await app.inject({
    method: "GET",
    url: `/api/organizer/events/${event.id}`,
    cookies: { catraca_session: other },
  });
  assert.equal(foreign.statusCode, 404);
  assert.equal(JSON.stringify(foreign.json()).includes(event.name), false);

  await app.close();
});
