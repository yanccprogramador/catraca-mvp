import assert from "node:assert/strict";
import test from "node:test";
import { seed } from "../src/seed.js";
import { buildApp } from "../src/app.js";

process.env.DATABASE_URL ??= "postgres://catraca:catraca@localhost:5433/catraca";

function cookieFrom(response: { headers: Record<string, unknown> }): string | undefined {
  const raw = response.headers["set-cookie"];
  const header = Array.isArray(raw) ? raw.join(";") : String(raw ?? "");
  const match = header.match(/catraca_session=([^;]+)/);
  return match?.[1];
}

async function login(app: Awaited<ReturnType<typeof buildApp>>, email: string, password: string) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email, password },
  });
  assert.equal(response.statusCode, 200);
  const session = cookieFrom(response);
  assert.ok(session);
  return session;
}

test("visitante e participante recebem 403 na área de organizador sem dados de evento", async () => {
  await seed();
  const app = await buildApp();

  const visitor = await app.inject({ method: "GET", url: "/api/organizer/events" });
  assert.equal(visitor.statusCode, 403);
  assert.equal(visitor.json().events, undefined);
  assert.equal(JSON.stringify(visitor.json()).includes("evt_"), false);

  const participantSession = await login(app, "participante@catraca.local", "senha-p");
  const participant = await app.inject({
    method: "GET",
    url: "/api/organizer/events",
    cookies: { catraca_session: participantSession },
  });
  assert.equal(participant.statusCode, 403);
  assert.equal(participant.json().events, undefined);

  await app.close();
});

test("organizador autenticado acessa a lista da própria área", async () => {
  await seed();
  const app = await buildApp();
  const session = await login(app, "org-a@catraca.local", "senha-a");
  const response = await app.inject({
    method: "GET",
    url: "/api/organizer/events",
    cookies: { catraca_session: session },
  });
  assert.equal(response.statusCode, 200);
  assert.ok(Array.isArray(response.json().events));
  await app.close();
});
