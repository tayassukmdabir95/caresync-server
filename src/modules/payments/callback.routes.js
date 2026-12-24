import {Router} from "express";
import {rateLimit} from "express-rate-limit";
import {env} from "../../config/env.js";
import {confirmPayment} from "./payments.service.js";
const router=Router();
const limit=rateLimit({windowMs:60000,limit:120,standardHeaders:"draft-8",legacyHeaders:false,message:{message:"Try again later."}});
router.post("/:kind",limit,async(req,res)=>{
 const kind=req.params.kind;
 if(!["success","fail","cancel","ipn"].includes(kind))return res.sendStatus(404);
 const {tran_id:tranId,val_id:valId}=req.body||{};
 const validRef=typeof tranId==="string"&&/^CS-[a-f0-9-]{36}$/.test(tranId);
 const redirect=(target)=>res.redirect(303,env.clientUrl+"/payment/"+target+(validRef?"?tranId="+encodeURIComponent(tranId):""));
 if(kind==="fail"||kind==="cancel")return redirect(kind);
 try{
  if(!validRef) return res.status(400).json({message:"Invalid transaction reference."});
  await confirmPayment(tranId,valId);
  if(kind==="ipn")return res.json({received:true});
  return redirect("success");
 }catch(e){
  if(kind==="ipn")return res.status(e.status||500).json({message:"Payment verification not completed."});
  return redirect("fail");
 }
});
export default router;
