import {Router} from "express";
import {operator} from "./analytics.controller.js";
const router=Router();router.get("/operator",operator);
export default router;
