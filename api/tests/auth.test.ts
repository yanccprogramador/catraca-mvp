import assert from "node:assert/strict";
import test from "node:test";
import { pool } from "../src/db.js";
import { seed } from "../src/seed.js";
import { buildApp } from "../src/app.js";

process.env.DATABASE_URL ??= "postgres://catraca:catraca@localhost:5433/catraca";

function cookieFrom(response: { headers: Record<string, unknown> }): string | undefined {
  const raw = response.headers["set-cookie"];
  const header = Array.isArray(raw) ? raw.join(";") : String(raw ?? "");
  const match = header.match(/catraca_session=([^;]+)/);
  return match?.[1];
}

test("cadastro público cria somente participante e login abre sessão", async () => {
  await seed();
  const app = await buildApp();
  const email = `novo-${Date.now()}@catraca.local`;

  const registered = await app.inject({
    method: "POST",
    url: "/api/auth/register",
    payload: { name: "Nova Pessoa", email, password: "senha-n", role: "organizer" },
  });
  assert.equal(registered.statusCode, 201);
  const created = registered.json();
  assert.equal(created.role, "participant");
  assert.equal(created.email, email);
  assert.equal(created.password, undefined);
  assert.equal(created.passwordHash, undefined);

  const organizerSignup = await app.inject({
    method: "POST",
    url: "/api/auth/register-organizer",
    payload: { name: "Org", email: `org-${Date.now()}@catraca.local`, password: "x" },
  });
  assert.equal(organizerSignup.statusCode, 404);

  const login = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email, password: "senha-n" },
  });
  assert.equal(login.statusCode, 200);
  assert.equal(login.json().role, "participant");
  const setCookie = String(login.headers["set-cookie"] ?? "");
  assert.match(setCookie, /catraca_session=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  assert.match(setCookie, /Path=\//i);

  const session = cookieFrom(login);
  assert.ok(session);

  const me = await app.inject({
    method: "GET",
    url: "/api/auth/me",
    cookies: { catraca_session: session },
  });
  assert.equal(me.statusCode, 200);
  assert.equal(me.json().email, email);

  const logout = await app.inject({
    method: "POST",
    url: "/api/auth/logout",
    cookies: { catraca_session: session },
  });
  assert.equal(logout.statusCode, 204);

  const meAfter = await app.inject({
    method: "GET",
    url: "/api/auth/me",
    cookies: { catraca_session: session },
  });
  assert.equal(meAfter.statusCode, 401);

  await app.close();
});

test("login da seed autentica o organizador A", async () => {
  await seed();
  const app = await buildApp();
  const login = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email: "org-a@catraca.local", password: "senha-a" },
  });
  assert.equal(login.statusCode, 200);
  assert.equal(login.json().role, "organizer");
  const session = cookieFrom(login);
  assert.ok(session);
  const me = await app.inject({
    method: "GET",
    url: "/api/auth/me",
    cookies: { catraca_session: session },
  });
  assert.equal(me.statusCode, 200);
  assert.equal(me.json().email, "org-a@catraca.local");
  await app.close();
});

test.after(async () => {
  await pool.end();
});
