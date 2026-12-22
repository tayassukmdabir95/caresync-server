import { ObjectId } from "mongodb";
import { getDatabase } from "../../config/db.js";
import { summaryProjection } from "../doctors/doctors.service.js";
const users=()=>getDatabase().collection("users");
const asId=req=>/^[0-9a-f]{24}$/i.test(req.params.id||"")?new ObjectId(req.params.id):null;

export async function listDoctors(req,res){
  const doctors=await users().find({role:"operator"},{projection:summaryProjection}).sort({"application.submittedAt":-1}).toArray();
  res.json({doctors});
}
export async function listUsers(req,res){
  res.json({users:await users().find({},{projection:{name:1,email:1,role:1,status:1,verificationStatus:1}}).sort({createdAt:-1}).toArray()});
}
export async function credential(req,res){
  const id=asId(req);
  if(!id)return res.status(400).json({message:"Invalid account ID"});
  const row=await users().findOne({_id:id,role:"operator"},{projection:{application:1}});
  const file=row?.application;
  if(!file?.credential)return res.status(404).json({message:"No credential submitted"});
  const ext={"application/pdf":"pdf","image/png":"png","image/jpeg":"jpg"}[file.credentialType];
  if(!ext)return res.status(404).json({message:"Unsupported credential"});
  res.set({"Cache-Control":"no-store","Content-Disposition":'attachment; filename="credential.'+ext+'"',"Content-Type":file.credentialType});
  res.send(Buffer.from(file.credential,"base64"));
}
export async function review(req,res){
  const id=asId(req),{decision,revision,note}=req.body||{};
  if(!id||!["approved","rejected"].includes(decision)||typeof revision!=="string"||typeof note!=="string"||
    note.trim().length>500||(decision==="rejected"&&!note.trim()))return res.status(400).json({message:"Choose a decision and provide a rejection reason."});
  const result=await users().updateOne({_id:id,role:"operator",verificationStatus:"pending","application.revision":revision},
    {$set:{verificationStatus:decision,verified:decision==="approved",reviewNote:note.trim(),reviewedAt:new Date(),reviewedBy:req.user.id}});
  if(!result.matchedCount)return res.status(409).json({message:"Application changed or already reviewed. Reload."});
  res.json({message:"Application "+decision});
}
export async function badge(req,res){
  const id=asId(req);
  if(!id||typeof req.body?.verified!=="boolean")return res.status(400).json({message:"Invalid badge change"});
  const result=await users().updateOne({_id:id,role:"operator",verificationStatus:"approved"},{$set:{verified:req.body.verified}});
  if(!result.matchedCount)return res.status(409).json({message:"Approve the application first."});
  res.json({message:"Badge updated"});
}
export async function manage(req,res){
  const id=asId(req),{status,role}=req.body||{};
  if(!id||String(id)===req.user.id||(status!==undefined&&!["active","suspended"].includes(status))||
    (role!==undefined&&!["patient","operator","admin"].includes(role))||((status===undefined)===(role===undefined)))
    return res.status(400).json({message:"Choose one valid status or role change."});
  const changes=status!==undefined?{status}:{role,verified:false,verificationStatus:role==="operator"?"pending":null};
  const update={$set:changes};
  if(role!==undefined)update.$unset={application:"",reviewNote:""};
  const filter={_id:id,role:{$ne:"admin"}};
  if(role!==undefined)filter.role={$nin:["admin",role]};
  const result=await users().updateOne(filter,update);
  if(!result.matchedCount)return res.status(409).json({message:"Account unchanged or protected administrator."});
  await getDatabase().collection("sessions").deleteMany({userId:id});
  res.json({message:"Account updated. Previous sessions revoked."});
}
export function pending(req,res){res.status(501).json({message:"The admin module is planned for a later step."});}
