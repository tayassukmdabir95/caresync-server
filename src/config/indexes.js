export async function ensureIndexes(db) {
  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("users").createIndex({ googleSub: 1 }, { unique: true, sparse: true });
  await db.collection("departments").createIndex({ slug: 1 }, { unique: true });
  await db.collection("clinics").createIndex({ slug: 1 }, { unique: true });
  await db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}
