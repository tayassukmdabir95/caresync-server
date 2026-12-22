import dotenv from "dotenv";

dotenv.config({ quiet: true });
export const env = {
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  mongoUri: process.env.MONGODB_URI || "",
  dbName: process.env.DB_NAME || "caresync",
  jwtSecret: process.env.JWT_SECRET || "",
};
