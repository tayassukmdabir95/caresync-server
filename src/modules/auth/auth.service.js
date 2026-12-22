import { getDatabase } from "../../config/db.js";
import { hashPassword } from "../../lib/password.js";

const clean = (value) => typeof value === "string" ? value.trim() : "";

export function parseRegistration(body = {}) {
  const name = clean(body?.name);
  const email = clean(body?.email).toLowerCase();
  const photoURL = clean(body?.photoURL);
  const password = body?.password;
  const role = body?.role;
  if (name.length < 2 || name.length > 80) return { error: "Enter a name of 2–80 characters." };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!["patient", "operator"].includes(role)) return { error: "Choose patient or operator." };
  if (typeof password !== "string" || password.length < 6 || password.length > 128 ||
      !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    return { error: "Use 6–128 characters with uppercase and lowercase letters." };
  }
  if (photoURL.length > 2048 || !URL.canParse(photoURL) || new URL(photoURL).protocol !== "https:") {
    return { error: "Enter an HTTPS profile image URL." };
  }
  return { name, email, password, role, photoURL };
}

export function publicUser(user) {
  const { _id, name, email, role, photoURL, verificationStatus } = user;
  return { id: _id.toString(), name, email, role, photoURL, verificationStatus };
}

export async function createAccount({ password, name, email, role, photoURL }) {
  const users = getDatabase().collection("users");
  const account = {
    name, email, role, photoURL, status: "active", createdAt: new Date(),
    passwordHash: await hashPassword(password),
    ...(role === "operator" && { verificationStatus: "pending" }),
  };
  const { insertedId } = await users.insertOne(account);
  return publicUser({ ...account, _id: insertedId });
}

export async function findByEmail(email) {
  return getDatabase().collection("users").findOne({ email: clean(email).toLowerCase() });
}
