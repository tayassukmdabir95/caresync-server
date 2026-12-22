import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

if (existsSync(".env")) {
  console.log("Kept existing .env. Check MONGODB_URI, DB_NAME and JWT_SECRET manually.");
} else {
  const config = readFileSync(".env.example", "utf8")
    .replace(/^JWT_SECRET=.*$/m, "JWT_SECRET=" + randomBytes(48).toString("hex"))
    .replace(/^DEMO_PASSWORD=.*$/m, "DEMO_PASSWORD=Aa" + randomBytes(16).toString("hex"));
  writeFileSync(".env", config, { flag: "wx", mode: 0o600 });
  console.log("Created private .env. Set MONGODB_URI before seeding.");
}
