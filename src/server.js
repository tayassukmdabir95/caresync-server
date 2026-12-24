import app from "./app.js";
import { env } from "./config/env.js";
import { closeDatabase, connectDatabase } from "./config/db.js";

try {
  if(process.env.NODE_ENV==="production"&&(!env.mongoUri||env.jwtSecret.length<32||!env.clientUrl.startsWith("https://")))throw new Error("Production configuration missing");
  await connectDatabase();
  console.log(env.mongoUri ? "Atlas connected" : "Atlas skipped (no MONGODB_URI)");
  const server = app.listen(env.port, "0.0.0.0", () => {
    console.log(`CareSync API listening on port ${env.port}`);
  });
  const shutdown = () => server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch {
  console.error("Database setup failed. Check the URI, IP access, database permissions and unique indexes.");
  await closeDatabase();
  process.exitCode = 1;
}
