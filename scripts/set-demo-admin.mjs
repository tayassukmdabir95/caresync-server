import { connectDatabase, getDatabase, closeDatabase } from "../src/config/db.js";
import { env } from "../src/config/env.js";
import { hashPassword, verifyPassword } from "../src/lib/password.js";

const email = "admin@caresync.com";
const password = process.env.SUBMISSION_ADMIN_PASSWORD;
if (!env.mongoUri || env.dbName !== "caresync" || process.env.NODE_ENV === "production" ||
    process.argv[2] !== "--demo-only" || !password || password.length < 10) {
  console.error("Use the isolated caresync demo database locally. Set SUBMISSION_ADMIN_PASSWORD in .env and run with --demo-only.");
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    const db = getDatabase();
    const users = db.collection("users");
    const filter = {email, role:"admin", isDemo:true, status:"active"};
    const user = await users.findOne(filter);
    if (!user) {
      console.error("Active seeded demo admin missing. Check the database and seed account. No password changed.");
      process.exitCode = 1;
    } else {
      if (!(await verifyPassword(password, user.passwordHash))) {
        const result = await users.updateOne({...filter, _id:user._id, passwordHash:user.passwordHash},
          {$set:{passwordHash:await hashPassword(password)}});
        if (!result.matchedCount) throw new Error("Account changed");
      }
      await db.collection("sessions").deleteMany({userId:user._id});
      const saved = await users.findOne({...filter,_id:user._id});
      if (!saved || !(await verifyPassword(password,saved.passwordHash))) throw new Error("Verification failed");
      console.log("Verified demo admin password for admin@caresync.com. Previous admin sessions cleared.");
    }
  } catch {
    console.error("Could not finish verification. Check Atlas and the demo account, then retry.");
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
