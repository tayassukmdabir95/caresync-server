import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { getDatabase } from "../../config/db.js";
import { env } from "../../config/env.js";
import { publicUser } from "./auth.service.js";

const lifetime = 60 * 60 * 24;
const claims = { issuer: "caresync-api", audience: "caresync-client" };
export const cookie = {
  httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api",
};
export const maxAge = lifetime * 1000;
export const configured = () => env.jwtSecret.length >= 32;

export async function issueSession(user) {
  const id = randomUUID();
  const token = jwt.sign({ role: user.role }, env.jwtSecret, {
    ...claims, subject: String(user._id), jwtid: id, expiresIn: lifetime, algorithm: "HS256",
  });
  await getDatabase().collection("sessions").insertOne({
    _id: id, userId: user._id, expiresAt: new Date(Date.now() + maxAge),
  });
  return token;
}

export async function resolveSession(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { ...claims, algorithms: ["HS256"] });
  } catch {
    return null;
  }
  if (!payload.exp || typeof payload.jti !== "string" || !ObjectId.isValid(payload.sub)) return null;
  const db = getDatabase();
  const userId = new ObjectId(payload.sub);
  const active = await db.collection("sessions").findOne({
    _id: payload.jti, userId, expiresAt: { $gt: new Date() },
  });
  if (!active) return null;
  const user = await db.collection("users").findOne({ _id: userId }, { projection: { passwordHash: 0 } });
  if (!user) return null;
  if (user.status !== "active" || user.role !== payload.role) {
    await revokeSession(payload.jti);
    return { denied: true };
  }
  return { sessionId: payload.jti, user: publicUser(user) };
}

export async function revokeSession(id) {
  await getDatabase().collection("sessions").deleteOne({ _id: id });
}
