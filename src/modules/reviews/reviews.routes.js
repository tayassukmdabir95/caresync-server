import {Router} from "express";
import {own,submit} from "./reviews.controller.js";
const router=Router();
router.get("/appointments/:id",own);
router.post("/appointments/:id",submit);
export default router;
