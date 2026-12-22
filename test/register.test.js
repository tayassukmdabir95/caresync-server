import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRegistration } from "../src/modules/auth/auth.service.js";

const valid = {
  name: "Sample User", email: " Test@Example.test ", role: "operator",
  password: "Sample", photoURL: "https://example.test/avatar.jpg",
};
test("registration normalizes email and ignores privileged fields", () => {
  const result = parseRegistration({ ...valid, status: "active", verificationStatus: "approved" });
  assert.equal(result.email, "test@example.test");
  assert.equal(result.verificationStatus, undefined);
  assert.equal(result.status, undefined);
});
test("rejects invalid role, password, email and avatar", () => {
  for (const change of [{ role: "admin" }, { password: "abcdE" }, { password: "abcdef" },
    { password: "ABCDEF" }, { email: "abc" }, { photoURL: "file:///private" }]) {
    assert.ok(parseRegistration({ ...valid, ...change }).error);
  }
});
