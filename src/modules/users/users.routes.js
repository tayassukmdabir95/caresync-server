import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { profile, updateProfile, avatar } from "./users.controller.js";
const router = Router();
router.get("/me",profile);
router.patch("/me",updateProfile);
router.post("/me/avatar",rateLimit({windowMs:60000,limit:5}),avatar);
export default router;
