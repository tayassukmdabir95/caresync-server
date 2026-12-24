import {Router} from "express";
import {rateLimit} from "express-rate-limit";
import {chat} from "./assistant.controller.js";
const router=Router();
const limit=rateLimit({windowMs:60_000,limit:5,keyGenerator:req=>req.user.id,standardHeaders:"draft-8",legacyHeaders:false,message:{message:"Please wait a minute before sending another question."}});
router.post("/chat",limit,chat);
export default router;
