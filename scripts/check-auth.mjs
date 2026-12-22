import assert from "node:assert/strict";
import { runCheck } from "./check-register.mjs";

await runCheck(async ({ request, users, data, userId }) => {
  const login = (password = data.password) => request("/auth/login", { email: data.email, password });
  const me = (cookie) => request("/auth/me", undefined, cookie);
  async function signIn() {
    const response = await login();
    assert.equal(response.status, 200);
    const header = response.headers.getSetCookie().find(value => value.startsWith("accessToken=") && !value.startsWith("accessToken=;"));
    assert.match(header || "", /HttpOnly/i);
    return header.split(";")[0];
  }
  assert.equal((await me()).status, 401);
  assert.equal((await login("WrongPassword")).status, 401);
  const cookie = await signIn();
  for (let i = 0; i < 2; i++) {
    const response = await me(cookie);
    assert.equal(response.status, 200);
    const { user } = await response.json();
    assert.equal(user.role, "patient");
    assert.equal(user.id, String(userId));
    assert.ok(!("passwordHash" in user));
  }
  assert.equal((await request("/admin/users", undefined, cookie)).status, 403);
  assert.equal((await request("/slots", undefined, cookie)).status, 403);
  assert.equal((await request("/auth/logout", {}, cookie)).status, 200);
  assert.equal((await me(cookie)).status, 401);
  console.log("PASS login, session, role checks, logout and revoked cookie");
  const second = await signIn();
  await users.updateOne({ _id: userId }, { $set: { status: "suspended" } });
  assert.equal((await me(second)).status, 403);
  assert.equal((await login()).status, 403);
  console.log("PASS suspended session and blocked login");
});
