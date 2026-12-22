import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/password.js";

test("passwords use different salts and reject incorrect input", async () => {
  const password = "LocalTest22";
  const encoded = await hashPassword(password);
  assert.notEqual(encoded, await hashPassword(password));
  assert.equal(await verifyPassword(password, encoded), true);
  assert.equal(await verifyPassword("incorrect", encoded), false);
});
