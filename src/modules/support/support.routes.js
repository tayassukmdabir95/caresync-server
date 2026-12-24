import {Router} from "express";
import {rateLimit} from "express-rate-limit";
import {submit,track} from "./support.controller.js";
const router=Router();
const limiter=limit=>rateLimit({windowMs:15*60*1000,limit,standardHeaders:"draft-8",legacyHeaders:false,message:{message:"Please wait before trying again."}});
router.post("/tickets",limiter(10),submit);
router.post("/tickets/track",limiter(30),track);
export default router;
