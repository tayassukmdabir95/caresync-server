import {handler} from "../../lib/domain.js";
import {ownSlots,saveSlot,removeSlot,publicSlots} from "./slots.service.js";
export const list=handler(async(req,res)=>res.json({slots:await ownSlots(req.user.id)}));
export const create=handler(async(req,res)=>res.status(201).json({slot:await saveSlot(req.user.id,req.body)}));
export const edit=handler(async(req,res)=>res.json({slot:await saveSlot(req.user.id,req.body,req.params.id)}));
export const remove=handler(async(req,res)=>{await removeSlot(req.user.id,req.params.id);res.json({message:"Slot removed."})});
export const availability=handler(async(req,res)=>res.json({slots:await publicSlots(req.params.id)}));
