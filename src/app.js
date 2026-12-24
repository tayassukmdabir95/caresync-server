import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { notFound, handleError } from "./middleware/errors.js";

const app = express();
app.disable("x-powered-by");
if (process.env.TRUST_PROXY_HOPS === "1") app.set("trust proxy", 1);
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use("/api", (req, res, next) => {
  if (req.method==="POST" && /^\/payments\/callback\/(success|fail|cancel|ipn)$/.test(req.path)) return next();
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && req.headers.origin && req.headers.origin !== env.clientUrl) return res.status(403).json({message:"Unexpected origin."});
  next();
});

app.get("/", (req, res) => res.json({ name: "CareSync API", health: "/api/health" }));
app.use("/api", routes);
app.use(notFound);
app.use(handleError);
export default app;
