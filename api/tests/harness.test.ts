import assert from "node:assert/strict";
import test from "node:test";

const api = process.env.API_URL ?? "http://localhost:3080";

test("health da API responde", async () => {
  const response = await fetch(`${api}/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
});
