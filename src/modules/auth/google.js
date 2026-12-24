import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { ObjectId } from "mongodb";
import { getDatabase } from "../../config/db.js";
import { env } from "../../config/env.js";
import { configured, cookie, issueSession, maxAge, resolveSession } from "./session.service.js";

const stateCookie = { ...cookie, path: "/api/auth/google" };
const clientId = process.env.GOOGLE_CLIENT_ID;
const secret = process.env.GOOGLE_CLIENT_SECRET;
const callback = (process.env.GOOGLE_CALLBACK_ORIGIN || process.env.API_BASE_URL || "http://localhost:5000").replace(/\/$/, "") + "/api/auth/google/callback";
const oauth = new OAuth2Client(clientId, secret, callback);
const ready = () => configured() && clientId && secret;
const errorUrl = (code) => env.clientUrl + "/login?google=" + code;

export function beginGoogle(req, res) {
  if (!ready()) return req.method === "POST" ? res.status(503).json({ message: "Configure Google credentials first." }) : res.redirect(errorUrl("setup"));
  const state = randomBytes(32).toString("hex");
  const data = { state, link: req.sessionId || null };
  const ticket = jwt.sign(data, env.jwtSecret, { expiresIn: "10m", audience: "google-flow" });
  res.cookie("googleFlow", ticket, { ...stateCookie, maxAge: 600000 });
  const url = oauth.generateAuthUrl({ scope: ["openid", "email", "profile"], state, prompt: "select_account" });
  if (req.method === "POST") return res.json({ url });
  res.redirect(url);
}

export async function googleAccount(profile, linkId, users) {
  if (!profile?.sub || !profile.email || profile.email_verified !== true) return { error: "identity" };
  const email = profile.email.toLowerCase();
  const googleSub = profile.sub;
  const known = await users.findOne({ googleSub });
  if (known && known.status !== "active") return { error: "blocked" };
  if (linkId) {
    const filter = { _id: new ObjectId(linkId), status: "active", email };
    if (known && String(known._id) !== linkId) return { error: "conflict" };
    const account = await users.findOneAndUpdate({ ...filter, $or: [{ googleSub: { $exists: false } }, { googleSub }] },
      { $set: { googleSub } }, { returnDocument: "after" });
    return account || { error: "mismatch" };
  }
  if (known) return known;
  if (await users.findOne({ email })) return { error: "existing" };
  const account = {
    name: profile.name || email.split("@")[0], email, googleSub, role: "patient",
    status: "active", photoURL: profile.picture || "", createdAt: new Date(),
  };
  const { insertedId } = await users.insertOne(account);
  return { ...account, _id: insertedId };
}

export async function finishGoogle(req, res) {
  res.clearCookie("googleFlow", stateCookie);
  const fail = code => res.redirect(errorUrl(code));
  if (!ready()) return fail("setup");
  let flow;
  try {
    flow = jwt.verify(req.cookies.googleFlow, env.jwtSecret, { audience: "google-flow", algorithms: ["HS256"] });
    if (!flow.state || flow.state !== req.query.state) return fail("state");
  } catch { return fail("state"); }
  if (req.query.error || typeof req.query.code !== "string") return fail("cancelled");
  try {
    let linkId;
    if (flow.link) {
      const current = await resolveSession(req.cookies.accessToken);
      if (current?.sessionId !== flow.link) return fail("state");
      linkId = current.user.id;
    }
    const { tokens } = await oauth.getToken(req.query.code);
    const ticket = await oauth.verifyIdToken({ idToken: tokens.id_token, audience: clientId });
    const user = await googleAccount(ticket.getPayload(), linkId, getDatabase().collection("users"));
    if (user.error) return fail(user.error);
    if (!linkId) {
      const token = await issueSession(user);
      res.clearCookie("accessToken", { ...cookie, path: "/api" });
      res.cookie("accessToken", token, { ...cookie, maxAge });
    }
    res.redirect(env.clientUrl + "/dashboard/" + user.role + (linkId ? "?linked=1" : ""));
  } catch (err) {
    return fail(err.code === 11000 ? "conflict" : "failed");
  }
}
