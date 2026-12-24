import { searchDoctors } from "./search.js";
import { featured,doctorDetail,listCatalog,catalogDetail,statistics } from "./catalog.service.js";
import { getDatabase } from "../../config/db.js";

export async function featuredDoctors(req,res){res.json({doctors:await featured()})}
export async function specialist(req,res){
 const doctor=await doctorDetail(req.params.id);
 if(!doctor)return res.status(404).json({message:"Specialist not found"});
 res.json({doctor});
}
export const catalogList=kind=>async(req,res)=>res.json({[kind]:await listCatalog(kind)});
export const catalogOne=kind=>async(req,res)=>{
 const item=await catalogDetail(kind,req.params.slug);
 if(!item)return res.status(404).json({message:"Listing not found"});
 res.json({item});
};
export async function metrics(req,res){res.json(await statistics())}

function text(value,max){return typeof value==="string"&&value.trim().length<=max?value.trim():null}
export const catalogAdmin=kind=>async(req,res)=>{
 if(req.method==="GET")return res.json({[kind]:await listCatalog(kind)});
 const db=getDatabase(),collection=db.collection(kind);
 const description=text(req.body?.description??"",500);
 if(description===null)return res.status(400).json({message:"Description is too long"});
 const fields={description};
 if(kind==="clinics"){
  fields.city=text(req.body?.city,80);fields.area=text(req.body?.area,120);
  if(!fields.city||fields.area===null)return res.status(400).json({message:"Enter clinic city and area"});
 }
 try{
  if(req.method==="POST"){
   const name=text(req.body?.name,120);
   const slug=name?.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
   if(!slug)return res.status(400).json({message:"Enter a name using English letters or numbers"});
   await collection.insertOne({name,slug,...fields,createdAt:new Date()});
   return res.status(201).json({message:"Listing created"});
  }
  const changed=await collection.updateOne({slug:req.params.slug},{$set:fields});
  if(!changed.matchedCount)return res.status(404).json({message:"Listing not found"});
  res.json({message:"Listing updated"});
 }catch(err){if(err.code===11000)return res.status(409).json({message:"Name already exists"});throw err}
};
export async function search(req,res){
 try{res.json(await searchDoctors(req.query))}
 catch(err){if(err.status===400)return res.status(400).json({message:err.message});throw err}
}
