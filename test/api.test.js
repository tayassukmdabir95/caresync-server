import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { allowRoles } from "../src/middleware/auth.js";
import app from "../src/app.js";
import { env } from "../src/config/env.js";

let server, api;
before(async () => {
  env.jwtSecret = "temporary-test-only".repeat(3);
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
test("invalid sessions are rejected before database access", async () => {
  const res = await fetch(api + "/auth/me", { headers: { Cookie: "accessToken=invalid" } });
  assert.equal(res.status, 401);
});
test("patients cannot use admin routes", () => {
  let status;
  const response = { status(code) { status = code; return this; }, json() {} };
  allowRoles("admin")({ user: { role: "patient" } }, response, () => assert.fail("Unexpected access"));
  assert.equal(status, 403);
});
test("login rejects an unexpected browser origin", async () => {
  const res = await fetch(api + "/auth/login", {
    method: "POST", headers: { Origin: "https://example.test", "Content-Type": "application/json" }, body: "{}",
  });
  assert.equal(res.status, 403);
});
test("unknown routes and protected routes are distinguishable", async () => {
  assert.equal((await fetch(api + "/slots")).status, 401);
  assert.equal((await fetch(api + "/unknown")).status, 404);
});

test("support submission rejects invalid data before database access",async()=>{
 const result=await fetch(api+"/support/tickets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"A"})});
 assert.equal(result.status,400);
 assert.equal((await fetch(api+"/support/tickets")).status,404);
 assert.equal((await fetch(api+"/admin/tickets")).status,401);
 assert.equal((await fetch(api+"/support/tickets/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference:"invalid"})})).status,404);
});

test("only public payment callback paths bypass browser origin checks",async()=>{
 const a=await fetch(api+"/payments/callback/cancel",{method:"POST",headers:{Origin:"https://sandbox.sslcommerz.com","Content-Type":"application/x-www-form-urlencoded"},body:"tran_id=invalid",redirect:"manual"});
 assert.equal(a.status,303);
 const b=await fetch(api+"/payments/initiate",{method:"POST",headers:{Origin:"https://sandbox.sslcommerz.com","Content-Type":"application/json"},body:"{}"});
 assert.equal(b.status,403);
});

test("new patient, consultation and analytics APIs require authentication",async()=>{
 for(const path of ["/payments","/payments/123456789012345678901234/invoice/pdf","/consultations/queue","/favorites","/reviews/appointments/123456789012345678901234","/analytics/operator","/admin/analytics","/admin/transactions","/admin/appointments"])assert.equal((await fetch(api+path)).status,401,path);
});

test("assistant cannot be called without a patient session",async()=>{
 const res=await fetch(api+"/assistant/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:"Fictional rash",consent:true})});
 assert.equal(res.status,401);
 assert.match(res.headers.get("cache-control"),/no-store/);
});
test("private routes deny every incorrect role and preserve the correct role",()=>{
 for(const [required,wrong] of [["admin","operator"],["operator","patient"],["patient","admin"]]){
  let status,passed=false;
  const response={status(n){status=n;return this},json(){}};
  allowRoles(required)({user:{role:wrong}},response,()=>assert.fail("Wrong role"));
  assert.equal(status,403);
  allowRoles(required)({user:{role:required}},response,()=>{passed=true});
  assert.equal(passed,true);
 }
});
