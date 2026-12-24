import {Router} from "express";
import {initiate,status,history,invoice,download} from "./payments.controller.js";
const router=Router();
router.get("/",history);
router.get("/:id/invoice",invoice);
router.get("/:id/invoice/pdf",download);
router.post("/initiate",initiate);
router.get("/status/:tranId",status);
export default router;
