import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const options = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64, options);
  return ["scrypt-v1", salt.toString("hex"), key.toString("hex")].join(":");
}

export async function verifyPassword(password, encoded) {
  const [version, salt, expected] = (encoded || "").split(":");
  if (version !== "scrypt-v1" || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(expected)) return false;
  const key = await derive(password, Buffer.from(salt, "hex"), 64, options);
  return timingSafeEqual(key, Buffer.from(expected, "hex"));
}
