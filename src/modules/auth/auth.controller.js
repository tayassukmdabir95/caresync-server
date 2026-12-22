import { parseRegistration, createAccount, findByEmail, publicUser } from "./auth.service.js";
import { verifyPassword } from "../../lib/password.js";
import { configured, issueSession, cookie, maxAge, revokeSession } from "./session.service.js";

export async function register(req, res) {
  const data = parseRegistration(req.body);
  if (data.error) return res.status(400).json({ message: data.error });
  try {
    const user = await createAccount(data);
    res.status(201).json({ user });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Email already registered." });
    throw error;
  }
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || !email.trim() || email.length > 254 ||
      typeof password !== "string" || !password || password.length > 128) {
    return res.status(400).json({ message: "Enter your email and password." });
  }
  if (!configured()) return res.status(503).json({ message: "Authentication is not configured" });
  const account = await findByEmail(email);
  if (!account || !(await verifyPassword(password, account.passwordHash))) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  if (account.status !== "active") return res.status(403).json({ message: "Account unavailable." });
  const token = await issueSession(account);
  res.clearCookie("accessToken", { ...cookie, path: "/api" });
  res.cookie("accessToken", token, { ...cookie, maxAge }).json({ user: publicUser(account) });
}

export function currentUser(req, res) {
  res.json({ user: req.user });
}

export async function logout(req, res) {
  await revokeSession(req.sessionId);
  res.clearCookie("accessToken", { ...cookie, path: "/api" });
  res.clearCookie("accessToken", cookie).json({ message: "Signed out" });
}
