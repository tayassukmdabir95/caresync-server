import app from "./app.js";
import { env } from "./config/env.js";
import { closeDatabase, connectDatabase } from "./config/db.js";

try {
  await connectDatabase();
  console.log(env.mongoUri ? "Atlas connected" : "Atlas skipped (no MONGODB_URI)");
  const server = app.listen(env.port, () => {
    console.log(`CareSync API listening on port ${env.port}`);
  });
  const shutdown = () => server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch {
  console.error("Atlas connection failed. Check MONGODB_URI and Atlas access settings.");
  await closeDatabase();
  process.exitCode = 1;
}
