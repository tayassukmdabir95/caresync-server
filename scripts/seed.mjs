import { connectDatabase, closeDatabase, getDatabase } from "../src/config/db.js";
import { env } from "../src/config/env.js";
import { hashPassword } from "../src/lib/password.js";

const names = ["Cardiology", "Neurology", "Pediatrics", "Dermatology", "Orthopedics", "General Medicine"];
const clinics = [
  { name: "Shapla Care Centre", city: "Dhaka", area: "Dhanmondi" },
  { name: "Bayview Specialist Clinic", city: "Chattogram", area: "Panchlaish" },
];
const users = [
  ["Demo Patient", "patient@example.test", "patient"],
  ["Demo Operator", "operator@example.test", "operator"],
  ["Demo Admin", "admin@caresync.com", "admin"],
];

async function add(collection, key, fields) {
  return getDatabase().collection(collection).updateOne(key, {
    $setOnInsert: { ...fields, isDemo: true, createdAt: new Date() },
  }, { upsert: true });
}

const password = process.env.DEMO_PASSWORD;
if (!env.mongoUri || env.dbName !== "caresync" || process.env.NODE_ENV === "production" || !password || password.length < 12) {
  console.error("Use a dedicated development DB_NAME=caresync, MONGODB_URI and a private DEMO_PASSWORD (12+ characters).");
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    for (const name of names) {
      await add("departments", { slug: name.toLowerCase().replaceAll(" ", "-") }, { name });
    }
    for (const clinic of clinics) {
      await add("clinics", { slug: clinic.name.toLowerCase().replaceAll(" ", "-") }, clinic);
    }
    for (const [name, email, role] of users) {
      const result = await add("users", { email }, {
        name, role, photoURL: "", status: "active", passwordHash: await hashPassword(password),
        ...(role === "operator" && { verificationStatus: "pending" }),
      });
      console.log(role, result.upsertedCount ? "created" : "already exists, unchanged");
    }
    console.log("Seed complete. Counts include existing records.");
    for (const name of ["departments", "clinics", "users"]) {
      console.log(name, await getDatabase().collection(name).countDocuments());
    }
  } catch (error) {
    console.error("Seed failed. Check URI, IP access, database roles and indexes. Code", error.code || error.name);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
