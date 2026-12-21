import assert from "node:assert/strict";
import test from "node:test";

const web = process.env.WEB_URL ?? "http://localhost:5173";

test("interface responde", async () => {
  const response = await fetch(web);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Catraca/);
});
