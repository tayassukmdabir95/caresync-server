import {Router} from "express";
import {initiate,status} from "./payments.controller.js";
const router=Router();
router.post("/initiate",initiate);
router.get("/status/:tranId",status);
export default router;
