import { beginGoogle, finishGoogle } from "./google.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth } from "../../middleware/auth.js";
import { env } from "../../config/env.js";
import { register, login, currentUser, logout } from "./auth.controller.js";

const router = Router();
const limit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30,
  standardHeaders: "draft-8", legacyHeaders: false,
  message: { message: "Please wait before trying again." },
});
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && req.headers.origin && req.headers.origin !== env.clientUrl) {
    return res.status(403).json({ message: "Unexpected origin." });
  }
  if (req.method === "POST" && !req.is("application/json")) {
    return res.status(415).json({ message: "Use application/json." });
  }
  next();
});
router.get("/google", limit, beginGoogle);
router.post("/google/link", limit, requireAuth, beginGoogle);
router.get("/google/callback", finishGoogle);
router.post("/register", limit, register);
router.post("/login", limit, login);
router.get("/me", requireAuth, currentUser);
router.post("/logout", requireAuth, logout);

export default router;
