import {getDatabase,transaction} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {publicDoctorFilter} from "../catalog/catalog.service.js";
const validTime=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
export function parseSlot(body,now=new Date()){
 const {date,startTime,endTime,fee,mode}=body||{};
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof startTime!=="string"||typeof endTime!=="string"||!validTime.test(startTime)||!validTime.test(endTime))throw problem(400,"Choose a valid date and start/end time.");
 const day=new Date(date+"T00:00:00Z");
 if(!Number.isFinite(+day)||day.toISOString().slice(0,10)!==date)throw problem(400,"Invalid date.");
 const startAt=new Date(date+"T"+startTime+":00+06:00"),endAt=new Date(date+"T"+endTime+":00+06:00");
 const mins=(endAt-startAt)/60000;
 if(startAt<=now||startAt>new Date(+now+180*86400000)||mins<5||mins>240)throw problem(400,"Choose a future slot within 180 days, lasting 5–240 minutes on the same day.");
 if(!Number.isSafeInteger(fee)||fee<10||fee>100000)throw problem(400,"Fee must be a whole number between ৳10 and ৳100,000.");
 if(!["in-person","online"].includes(mode))throw problem(400,"Choose a consultation mode.");
 return {date,startTime,endTime,startAt,endAt,fee,mode};
}
export function overlapFilter(doctorId,startAt,endAt,exclude){
 return {doctorId,startAt:{$lt:endAt},endAt:{$gt:startAt},...(exclude&&{_id:{$ne:exclude}})};
}
export async function lockDoctor(db,session,doctorId){
 const doctor=await db.collection("users").findOneAndUpdate({_id:doctorId,...publicDoctorFilter},{$inc:{scheduleVersion:1}},{session,returnDocument:"after",projection:{name:1,"application.clinic":1,"application.city":1,"application.registrationNumber":1}});
 if(!doctor)throw problem(403,"Only active, approved, verified specialists can manage consultations.");
 return doctor;
}
export function slotView(s){
 return {id:String(s._id),doctorId:String(s.doctorId),doctorName:s.doctorName,clinic:s.clinic,city:s.city,date:s.date,startTime:s.startTime,endTime:s.endTime,startAt:s.startAt,endAt:s.endAt,fee:s.fee,mode:s.mode,status:s.status==="held"&&s.holdUntil<=new Date()?"available":s.status};
}
export async function ownSlots(userId){
 const rows=await getDatabase().collection("slots").find({doctorId:objectId(userId)}).sort({startAt:1}).limit(500).toArray();
 return rows.map(slotView);
}
export async function saveSlot(userId,body,id){
 const doctorId=objectId(userId),fields=parseSlot(body),slotId=id?objectId(id):null;
 return transaction(async(db,session)=>{
  const doctor=await lockDoctor(db,session,doctorId);
  const slots=db.collection("slots");
  if(slotId&&await slots.findOne({_id:slotId,doctorId},{session}))await expireSlot(db,session,slotId);
  if(slotId&&!await slots.findOne({_id:slotId,doctorId,status:"available",startAt:{$gt:new Date()}},{session}))throw problem(409,"Slot cannot be edited.");
  if(await slots.findOne(overlapFilter(doctorId,fields.startAt,fields.endAt,slotId),{session}))throw problem(409,"This time overlaps another slot.");
  const record={...fields,doctorId,doctorName:doctor.name,clinic:doctor.application.clinic,city:doctor.application.city,status:"available",updatedAt:new Date()};
  if(slotId){await slots.updateOne({_id:slotId,doctorId},{$set:record},{session});return slotView({...record,_id:slotId})}
  const {insertedId}=await slots.insertOne({...record,createdAt:new Date()},{session});return slotView({...record,_id:insertedId});
 });
}
export async function removeSlot(userId,id){
 const doctorId=objectId(userId),slotId=objectId(id);
 return transaction(async(db,session)=>{
  await lockDoctor(db,session,doctorId);
  if(await db.collection("slots").findOne({_id:slotId,doctorId},{session}))await expireSlot(db,session,slotId);
  const deleted=await db.collection("slots").deleteOne({_id:slotId,doctorId,status:"available",startAt:{$gt:new Date()}},{session});
  if(!deleted.deletedCount)throw problem(409,"Only your own future available slots can be removed.");
 });
}
export async function publicSlots(id){
 const doctorId=objectId(id),db=getDatabase();
 if(!await db.collection("users").findOne({_id:doctorId,...publicDoctorFilter},{projection:{_id:1}}))throw problem(404,"Specialist unavailable.");
 const rows=await db.collection("slots").find({doctorId,startAt:{$gt:new Date()},$or:[{status:"available"},{status:"held",holdUntil:{$lte:new Date()}}]}).sort({startAt:1}).limit(150).toArray();
 return rows.map(slotView);
}

export async function expireSlot(db,session,slotId,now=new Date()){
 const slot=await db.collection("slots").findOne({_id:slotId,status:"held",holdUntil:{$lte:now}},{session});
 if(!slot)return;
 await db.collection("appointments").updateOne({_id:slot.appointmentId,status:"pending"},{$set:{status:"cancelled",cancelReason:"Reservation expired",updatedAt:now}},{session});
 await db.collection("slots").updateOne({_id:slotId,status:"held",appointmentId:slot.appointmentId},{$set:{status:"available",updatedAt:now},$unset:{appointmentId:"",holdUntil:""}},{session});
}
