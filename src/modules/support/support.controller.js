import {createTicket,trackTicket,listTickets,updateTicket} from "./support.service.js";
const handled=fn=>async(req,res)=>{
 res.set("Cache-Control","no-store");
 try{await fn(req,res)}catch(e){if(e.status===400)return res.status(400).json({message:e.message});throw e}
};
export const submit=handled(async(req,res)=>{
 if(!req.is("application/json"))return res.status(415).json({message:"Use application/json."});
 res.status(201).json({ticket:await createTicket(req.body)});
});
export const track=handled(async(req,res)=>{
 if(!req.is("application/json"))return res.status(415).json({message:"Use application/json."});
 const ticket=await trackTicket(req.body?.reference);
 if(!ticket)return res.status(404).json({message:"Ticket reference not found"});
 res.json({ticket});
});
export const list=handled(async(req,res)=>res.json(await listTickets(req.query)));
export const review=handled(async(req,res)=>{
 const row=await updateTicket(req.params.id,req.body?.status);
 if(!row)return res.status(404).json({message:"Ticket not found"});
 res.json({ticket:{id:String(row._id),status:row.status,updatedAt:row.updatedAt}});
});
