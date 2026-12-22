import { applicationFields,getApplication,submitApplication } from "./doctors.service.js";
import { getDatabase } from "../../config/db.js";

export async function options(req,res){
  const departments=await getDatabase().collection("departments").find({},{projection:{name:1}}).sort({name:1}).toArray();
  res.json({departments:departments.map(d=>d.name)});
}
export async function mine(req,res){res.json({doctor:await getApplication(req.user.id)});}
export async function apply(req,res){
  const fields=applicationFields(req.body);
  if(!fields)return res.status(400).json({message:"Complete all application fields and attach a PDF, JPEG or PNG up to 512 KB."});
  const result=await submitApplication(req.user.id,fields);
  if(result.error)return res.status(result.status).json({message:result.error});
  res.status(201).json(result);
}
export function pending(req,res){res.status(501).json({message:"The doctors module is planned for a later step."});}
