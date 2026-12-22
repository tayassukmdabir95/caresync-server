import { Router } from "express";
import { pending } from "./analytics.controller.js";

const router = Router();
// Replace this fallback with specific HTTP methods as this module is built.
router.use(pending);
export default router;
