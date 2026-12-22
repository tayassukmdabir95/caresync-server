import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import { getDatabase } from "../../config/db.js";
import { decodeFile } from "../../lib/uploads.js";

export function applicationFields(body) {
  const result={};
  for(const [key,max] of [["registrationNumber",60],["qualification",120],["department",80],["clinic",120],["city",80],["bio",800]]){
    if(typeof body?.[key]!=="string" || !body[key].trim() || body[key].trim().length>max)return null;
    result[key]=body[key].trim();
  }
  if(!Number.isInteger(body.experience)||body.experience<0||body.experience>70||
    !Number.isInteger(body.fee)||body.fee<0||body.fee>100000)return null;
  const file=decodeFile(body.credential,["application/pdf","image/jpeg","image/png"]);
  if(!file)return null;
  return {...result,experience:body.experience,fee:body.fee,credential:body.credential,credentialType:file.type,revision:randomUUID(),submittedAt:new Date()};
}
export const summaryProjection={name:1,email:1,role:1,status:1,photoURL:1,verificationStatus:1,verified:1,reviewNote:1,
  "application.registrationNumber":1,"application.qualification":1,"application.department":1,"application.clinic":1,"application.city":1,
  "application.bio":1,"application.experience":1,"application.fee":1,"application.credentialType":1,"application.revision":1,"application.submittedAt":1};

export async function getApplication(id) {
  return getDatabase().collection("users").findOne({_id:new ObjectId(id),role:"operator"},{projection:summaryProjection});
}
export async function submitApplication(id, application) {
  const db=getDatabase();
  // Require a department maintained by the platform.
  if(!await db.collection("departments").findOne({name:application.department})) return {error:"Choose a listed department.",status:400};
  const updated=await db.collection("users").findOneAndUpdate({_id:new ObjectId(id),role:"operator",status:"active",verificationStatus:{$ne:"approved"}},
    {$set:{application,verificationStatus:"pending",verified:false,reviewNote:""}},
    {returnDocument:"after",projection:summaryProjection});
  return updated ? {doctor:updated} : {error:"Approved applications cannot be edited here.",status:409};
}
