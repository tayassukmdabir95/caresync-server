import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { once } from "node:events";
import app from "../src/app.js";
import { connectDatabase, getDatabase, closeDatabase } from "../src/config/db.js";
import { env } from "../src/config/env.js";

// Start a temporary local API and delete only the account created by this test.
export async function runCheck(run) {
  let server, users, userId;
  if (env.dbName !== "caresync" || process.env.NODE_ENV === "production" || !env.mongoUri) {
    throw new Error("Configure the caresync development database first.");
  }
  try {
    await connectDatabase();
    users = getDatabase().collection("users");
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = "http://127.0.0.1:" + server.address().port + "/api";
    const request = (path, body, cookie) => fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", ...(cookie && { cookie }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = {
      name: "Temporary Patient", email: randomUUID() + "@example.test",
      password: "Aa" + randomUUID(), role: "patient", photoURL: "https://example.test/avatar.jpg",
    };
    const register = (change) => request("/auth/register", { ...data, ...change });
    assert.equal((await register({ role: "admin" })).status, 400);
    assert.equal((await register({ password: "lowercase" })).status, 400);
    const result = await register({});
    assert.equal(result.status, 201);
    const row = await users.findOne({ email: data.email });
    userId = row._id;
    assert.ok(row.passwordHash.startsWith("scrypt-v1:") && !row.password);
    assert.ok(!("passwordHash" in (await result.json()).user));
    assert.equal((await register({ email: data.email.toUpperCase() })).status, 409);
    console.log("PASS registration, validation, password storage, duplicate email");
    if (run) await run({ request, users, data, userId });
  } catch (error) {
    console.error("Check failed:", error.name, error.code || "", error.code === "ERR_ASSERTION" ? error.message : "");
    process.exitCode = 1;
  } finally {
    server?.close();
    try {
      if (userId) {
        await getDatabase().collection("sessions").deleteMany({ userId });
        await users.deleteOne({ _id: userId });
      }
    } finally {
      await closeDatabase();
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await runCheck();
