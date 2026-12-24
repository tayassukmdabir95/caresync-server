import {randomUUID} from "node:crypto";
import {getDatabase,transaction} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {paymentConfig,createGatewaySession,validateGateway,verifyPayment} from "./gateway.js";

export async function startPayment(userId,id,openGateway=createGatewaySession,config=paymentConfig){
 const patientId=objectId(userId),appointmentId=objectId(id),cfg=config();
 const result=await transaction(async(db,session)=>{
  const appointments=db.collection("appointments"),payments=db.collection("payments");
  const a=await appointments.findOne({_id:appointmentId,patientId},{session});
  if(!a)throw problem(404,"Appointment not found.");
  if(a.status!=="pending"||a.holdUntil<=new Date()||a.paymentStatus!=="unpaid")throw problem(409,"This appointment is not payable.");
  const existing=await payments.findOne({appointmentId},{session});
  if(existing){
   if(existing.status==="initiated"&&existing.gatewayUrl)return {payment:existing,reuse:true};
   throw problem(409,"A checkout was already attempted. Check your appointment; if unpaid, cancel and reserve again.");
  }
  const now=new Date(),payment={appointmentId,patientId,doctorId:a.doctorId,tranId:"CS-"+randomUUID(),amount:a.fee,currency:"BDT",status:"initiating",createdAt:now,updatedAt:now};
  await appointments.updateOne({_id:appointmentId,status:"pending"},{$set:{paymentAttempt:payment.tranId,updatedAt:now}},{session});
  await payments.insertOne(payment,{session});
  return {payment,reuse:false};
 });
 const {payment,reuse}=result;
 if(reuse)return {tranId:payment.tranId,gatewayUrl:payment.gatewayUrl};
 const payments=getDatabase().collection("payments");
 try{
  const gatewayUrl=await openGateway(payment,cfg);
  await payments.updateOne({tranId:payment.tranId,status:"initiating"},{$set:{status:"initiated",gatewayUrl,updatedAt:new Date()}});
  return {tranId:payment.tranId,gatewayUrl};
 }catch(e){
  await payments.updateOne({tranId:payment.tranId,status:"initiating"},{$set:{status:"init-error",updatedAt:new Date()}});
  throw e;
 }
}
export async function paymentStatus(userId,tranId){
 if(typeof tranId!=="string"||!/^CS-[a-f0-9-]{36}$/.test(tranId))throw problem(400,"Invalid transaction reference.");
 const p=await getDatabase().collection("payments").findOne({tranId,patientId:objectId(userId)});
 if(!p)throw problem(404,"Transaction not found.");
 const a=await getDatabase().collection("appointments").findOne({_id:p.appointmentId,patientId:p.patientId},{projection:{status:1,holdUntil:1,paymentStatus:1}});
 const status=a?.status==="pending"&&a.holdUntil<=new Date()?"cancelled":a?.status;
 return {tranId:p.tranId,appointmentId:String(p.appointmentId),amount:p.amount,currency:p.currency,status:p.status,appointmentStatus:status,paymentStatus:a?.paymentStatus};
}


export async function confirmPayment(tranId,valId,validate=validateGateway){
 if(typeof tranId!=="string"||!/^CS-[a-f0-9-]{36}$/.test(tranId)||typeof valId!=="string"||!valId||valId.length>100)throw problem(400,"Invalid callback reference.");
 const db=getDatabase(),payment=await db.collection("payments").findOne({tranId});
 if(!payment)throw problem(404,"Transaction not found.");
 if(["paid","review"].includes(payment.status)&&payment.validationId===valId)return payment.status;
 const verified=verifyPayment(payment,await validate(valId),valId);
 return transaction(async(db,session)=>{
  const payments=db.collection("payments"),appointments=db.collection("appointments"),slots=db.collection("slots");
  const p=await payments.findOne({tranId},{session});
  if(["paid","review"].includes(p.status)){
   if(p.validationId!==valId)throw problem(409,"A different validation reference is already recorded.");
   return p.status;
  }
  const a=await appointments.findOne({_id:p.appointmentId},{session}),now=new Date();
  const doctor=a&&await db.collection("users").findOneAndUpdate({_id:a.doctorId,role:"operator",status:"active",verificationStatus:"approved",verified:true,"application.revision":{$exists:true}},{$inc:{scheduleVersion:1}},{session,projection:{_id:1}});
  const slot=a&&await slots.findOne({_id:a.slotId,status:"held",appointmentId:a._id,holdUntil:{$gt:now}},{session});
  const canConfirm=!verified.risky&&doctor&&slot&&a.status==="pending"&&a.holdUntil>now&&a.startAt>now&&a.paymentStatus==="unpaid";
  const state=canConfirm?"paid":"review";
  const details={status:state,validationId:valId,bankTranId:verified.bankTranId,validatedAt:now,updatedAt:now,...(!canConfirm&&{reviewReason:verified.risky?"Gateway risk or unknown risk":"Reservation unavailable at validation"})};
  await payments.updateOne({_id:p._id},{$set:details},{session});
  if(canConfirm){
   await appointments.updateOne({_id:a._id},{$set:{status:"confirmed",paymentStatus:"paid",confirmedAt:now,updatedAt:now}},{session});
   await slots.updateOne({_id:a.slotId},{$set:{status:"booked",updatedAt:now},$unset:{holdUntil:""}},{session});
  }else if(a){
   await appointments.updateOne({_id:a._id},{$set:{paymentStatus:"review",updatedAt:now}},{session});
  }
  return state;
 });
}
