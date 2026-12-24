import {ObjectId} from "mongodb";
import {getDatabase,transaction} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {lockDoctor,expireSlot} from "../slots/slots.service.js";
export const holdMs=20*60*1000;
export function parseBooking(body){
 const slotId=objectId(body?.slotId);
 const symptoms=body?.symptoms??"";
 if(typeof symptoms!=="string"||symptoms.trim().length>1000)throw problem(400,"Symptoms must be no more than 1000 characters.");
 return {slotId,symptoms:symptoms.trim()};
}
export function appointmentView(a,now=new Date()){
 const expired=a.status==="pending"&&a.holdUntil<=now;
 return {id:String(a._id),doctorId:String(a.doctorId),slotId:String(a.slotId),doctorName:a.doctorName,clinic:a.clinic,city:a.city,date:a.date,startTime:a.startTime,endTime:a.endTime,startAt:a.startAt,endAt:a.endAt,mode:a.mode,fee:a.fee,symptoms:a.symptoms,status:expired?"cancelled":a.status,paymentStatus:a.paymentStatus,holdUntil:a.holdUntil,cancelReason:expired?"Reservation expired":a.cancelReason,createdAt:a.createdAt};
}
export async function reserve(user,body){
 const {slotId,symptoms}=parseBooking(body),patientId=objectId(user.id),initial=await getDatabase().collection("slots").findOne({_id:slotId});
 if(!initial)throw problem(404,"Slot not found.");
 return transaction(async(db,session)=>{
  const doctor=await lockDoctor(db,session,initial.doctorId);
  const now=new Date();
  await expireSlot(db,session,slotId,now);
  const slots=db.collection("slots"),slot=await slots.findOne({_id:slotId,doctorId:initial.doctorId,status:"available",startAt:{$gt:now}},{session});
  if(!slot)throw problem(409,"This slot is no longer available.");
  const _id=new ObjectId(),holdUntil=new Date(Math.min(+now+holdMs,+slot.startAt));
  const record={_id,slotId,doctorId:slot.doctorId,patientId,patientName:user.name,doctorName:doctor.name,doctorRegistrationNumber:doctor.application.registrationNumber||"",clinic:slot.clinic,city:slot.city,date:slot.date,startTime:slot.startTime,endTime:slot.endTime,startAt:slot.startAt,endAt:slot.endAt,mode:slot.mode,fee:slot.fee,symptoms,status:"pending",paymentStatus:"unpaid",holdUntil,createdAt:now,updatedAt:now};
  await slots.updateOne({_id:slotId,status:"available"},{$set:{status:"held",appointmentId:_id,holdUntil,updatedAt:now}},{session});
  await db.collection("appointments").insertOne(record,{session});
  return appointmentView(record);
 });
}
export async function ownAppointments(userId){
 const rows=await getDatabase().collection("appointments").find({patientId:objectId(userId)}).sort({createdAt:-1}).limit(200).toArray();
 return rows.map(a=>appointmentView(a));
}
export async function ownAppointment(userId,id){
 const a=await getDatabase().collection("appointments").findOne({_id:objectId(id),patientId:objectId(userId)});
 if(!a)throw problem(404,"Appointment not found.");
 return appointmentView(a);
}
export async function cancelAppointment(userId,id){
 const _id=objectId(id),patientId=objectId(userId);
 return transaction(async(db,session)=>{
  const appointments=db.collection("appointments"),a=await appointments.findOne({_id,patientId},{session});
  if(!a)throw problem(404,"Appointment not found.");
  if(a.status==="cancelled")return appointmentView(a);
  if(a.status!=="pending")throw problem(409,"Only pending appointments can be cancelled.");
  const now=new Date(),reason=a.holdUntil<=now?"Reservation expired":"Cancelled by patient";
  await appointments.updateOne({_id,status:"pending"},{$set:{status:"cancelled",cancelReason:reason,updatedAt:now}},{session});
  await db.collection("slots").updateOne({_id:a.slotId,status:"held",appointmentId:_id},{$set:{status:"available",updatedAt:now},$unset:{appointmentId:"",holdUntil:""}},{session});
  return appointmentView({...a,status:"cancelled",cancelReason:reason});
 });
}
