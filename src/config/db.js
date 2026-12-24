import { ensureIndexes } from "./indexes.js";
import { MongoClient } from "mongodb";
import { env } from "./env.js";

// Open a single shared client only when Atlas is configured.
let client;
let database;

export async function connectDatabase() {
  if (!env.mongoUri) return;
  client = new MongoClient(env.mongoUri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  database = client.db(env.dbName);
  await database.command({ ping: 1 });
  await ensureIndexes(database);
}

export function getDatabase() {
  if (!database) throw Object.assign(new Error("Database unavailable"), { status: 503 });
  return database;
}

export async function closeDatabase() {
  await client?.close();
  database = undefined;
}

export async function transaction(work) {
  if (!client || !database) throw Object.assign(new Error("Database unavailable"), {status:503});
  const session=client.startSession();
  try { return await session.withTransaction(()=>work(database,session),{readConcern:{level:"snapshot"},writeConcern:{w:"majority"}}); }
  finally { await session.endSession(); }
}
