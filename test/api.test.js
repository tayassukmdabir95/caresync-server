import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { env } from "../src/config/env.js";

let server, api;
before(async () => {
  env.jwtSecret = "temporary-test-only";
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  api = "http://127.0.0.1:" + server.address().port + "/api";
});
after(() => server.close());

test("health endpoint works without database access", async () => {
  const res = await fetch(api + "/health", { headers: { Origin: env.clientUrl } });
  assert.equal(res.headers.get("access-control-allow-origin"), env.clientUrl);
  assert.deepEqual(await res.json(), { ok: true, service: "caresync-api" });
});
test("private route groups require a token", async () => {
  for (const path of ["/appointments", "/slots", "/admin/users", "/analytics/operator"]) {
    assert.equal((await fetch(api + path)).status, 401);
  }
});
test("patient token cannot access the admin group", async () => {
  const token = jwt.sign({ sub: "test", role: "patient" }, env.jwtSecret, { expiresIn: 60 });
  const response = await fetch(api + "/admin/users", { headers: { Authorization: "Bearer " + token } });
  assert.equal(response.status, 403);
});
test("unfinished modules and unknown routes are distinguishable", async () => {
  assert.equal((await fetch(api + "/doctors")).status, 501);
  assert.equal((await fetch(api + "/unknown")).status, 404);
});
