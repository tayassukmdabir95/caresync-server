import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { register } from "./auth.controller.js";

const router = Router();
const limit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30,
  standardHeaders: "draft-8", legacyHeaders: false,
  message: { message: "Please wait before trying again." },
});
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && !req.is("application/json")) {
    return res.status(415).json({ message: "Use application/json." });
  }
  next();
});
router.post("/register", limit, register);

export default router;
