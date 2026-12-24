import {randomBytes,createHash} from "node:crypto";
import {ObjectId} from "mongodb";
import {getDatabase} from "../../config/db.js";

export const statuses=["open","in-progress","resolved"];
const invalid=message=>Object.assign(new Error(message),{status:400});
function field(value,label,min,max){
 if(typeof value!=="string")throw invalid(label+" is required");
 const trimmed=value.trim();
 if(trimmed.length<min||trimmed.length>max)throw invalid(label+" must contain "+min+"–"+max+" characters");
 return trimmed;
}
export function validateTicket(body){
 const name=field(body?.name,"Name",2,100);
 const email=field(body?.email,"Email",3,254).toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw invalid("Enter a valid email address");
 return {name,email,subject:field(body?.subject,"Subject",3,120),message:field(body?.message,"Message",10,2000)};
}
export function validateStatus(value){if(!statuses.includes(value))throw invalid("Invalid ticket status");return value}
const collection=()=>getDatabase().collection("supportTickets");
const hash=value=>createHash("sha256").update(value).digest("hex");
export async function createTicket(body){
 const data=validateTicket(body),reference=randomBytes(24).toString("hex"),now=new Date();
 await collection().insertOne({...data,referenceHash:hash(reference),status:"open",createdAt:now,updatedAt:now});
 return {reference,status:"open"};
}
export async function trackTicket(reference){
 if(typeof reference!=="string"||!/^[a-f0-9]{48}$/.test(reference))return null;
 return collection().findOne({referenceHash:hash(reference)},{projection:{_id:0,status:1,createdAt:1,updatedAt:1}});
}
export async function listTickets(query){
 const page=query.page===undefined?1:Number(query.page);
 if(query.page!==undefined&&(typeof query.page!=="string"||!/^\d+$/.test(query.page))||!Number.isSafeInteger(page)||page<1||page>10000)throw invalid("Invalid page");
 const filter=query.status===undefined||query.status===""?{}:{status:validateStatus(query.status)};
 const limit=20;
 const [rows,total]=await Promise.all([collection().find(filter,{projection:{referenceHash:0}}).sort({createdAt:-1,_id:-1}).skip((page-1)*limit).limit(limit).toArray(),collection().countDocuments(filter)]);
 return {tickets:rows.map(({_id,...rest})=>({id:String(_id),...rest})),total,page,totalPages:Math.ceil(total/limit)};
}
export async function updateTicket(id,status){
 if(!/^[a-f0-9]{24}$/i.test(id))return null;
 const next=validateStatus(status);
 return collection().findOneAndUpdate({_id:new ObjectId(id)},{$set:{status:next,updatedAt:new Date()}},{returnDocument:"after",projection:{referenceHash:0}});
}
