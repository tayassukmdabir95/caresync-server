import { ObjectId } from "mongodb";
import { getDatabase } from "../../config/db.js";
import { publicUser } from "../auth/auth.service.js";

export function profileFields(body) {
  const out = {};
  for (const [key, limit] of [["name",80],["bio",500],["phone",25],["photoURL",2048]]) {
    const value = body?.[key];
    if (typeof value !== "string" || value.trim().length > limit) return null;
    out[key] = value.trim();
  }
  if (out.name.length < 2 || (out.phone && !/^[+0-9 ()-]{5,25}$/.test(out.phone))) return null;
  if (out.photoURL && (!URL.canParse(out.photoURL) || new URL(out.photoURL).protocol !== "https:")) return null;
  return out;
}
export async function readProfile(id, changes) {
  const users = getDatabase().collection("users");
  const where = { _id: new ObjectId(id), status: "active" };
  const options = { projection: { name:1,email:1,role:1,photoURL:1,verificationStatus:1,bio:1,phone:1 } };
  const row = changes
    ? await users.findOneAndUpdate(where, { $set: { ...changes, updatedAt: new Date() } }, { ...options, returnDocument:"after" })
    : await users.findOne(where, options);
  return row && { ...publicUser(row), bio: row.bio || "", phone: row.phone || "" };
}
