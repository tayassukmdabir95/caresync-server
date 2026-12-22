import test from "node:test";
import assert from "node:assert/strict";
import { googleAccount } from "../src/modules/auth/google.js";
const profile = { sub: "sample", email: "Demo@example.test", email_verified: true };
test("unverified Google email is rejected", async () => {
  assert.equal((await googleAccount({ ...profile, email_verified: false })).error, "identity");
});
test("email alone never grants access to a password account", async () => {
  const users = { findOne: async filter => filter.email ? { role: "admin" } : null };
  assert.equal((await googleAccount(profile, null, users)).error, "existing");
});
test("new Google accounts are patients", async () => {
  const users = { findOne: async () => null, insertOne: async () => ({ insertedId: "sample" }) };
  const result = await googleAccount({ ...profile, role: "admin" }, null, users);
  assert.equal(result.role, "patient");
  assert.equal(result.email, "demo@example.test");
});
test("linked account must be active", async () => {
  const users = { findOne: async () => ({ status: "suspended" }) };
  assert.equal((await googleAccount(profile, null, users)).error, "blocked");
});
