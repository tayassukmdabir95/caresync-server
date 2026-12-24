import {getDatabase} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {publicDoctorFilter} from "../catalog/catalog.service.js";
const effectiveStatus={$cond:[{$and:[{$eq:["$status","pending"]},{$lte:["$holdUntil","$$NOW"]}]},"cancelled","$status"]};
const countByStatus=rows=>Object.fromEntries(rows.map(r=>[r._id,r.count]));
const cash=rows=>rows[0]?.total||0;
const monthlyGroup=field=>({$group:{_id:{$dateToString:{format:"%Y-%m",date:field,timezone:"Asia/Dhaka"}},count:{$sum:1}}});
function months(now=new Date()){
 const local=new Date(+now+6*3600000);const year=local.getUTCFullYear(),month=local.getUTCMonth();
 return Array.from({length:12},(_,i)=>{const d=new Date(Date.UTC(year,month-11+i,1));return d.toISOString().slice(0,7)});
}
function since(periods){return new Date(periods[0]+"-01T00:00:00+06:00")}
const sumGroup={$group:{_id:null,total:{$sum:"$amount"},count:{$sum:1}}};
const monthlyRevenue={$group:{_id:{$dateToString:{format:"%Y-%m",date:"$validatedAt",timezone:"Asia/Dhaka"}},revenue:{$sum:"$amount"},count:{$sum:1}}};
export async function operatorAnalytics(userId){
 const db=getDatabase(),doctorId=objectId(userId),periods=months(),start=since(periods),appts=db.collection("appointments"),payments=db.collection("payments");
 const [counts,paid,volume,earnings,ratings]=await Promise.all([
  appts.aggregate([{$match:{doctorId}},{$group:{_id:effectiveStatus,count:{$sum:1}}}]).toArray(),
  payments.aggregate([{$match:{doctorId,status:"paid"}},sumGroup]).toArray(),
  appts.aggregate([{$match:{doctorId,paymentStatus:"paid",startAt:{$gte:start}}},monthlyGroup("$startAt")]).toArray(),
  payments.aggregate([{$match:{doctorId,status:"paid",validatedAt:{$gte:start}}},monthlyRevenue]).toArray(),
  db.collection("reviews").aggregate([{$match:{doctorId}},{$group:{_id:null,average:{$avg:"$rating"},count:{$sum:1}}},{$project:{_id:0,average:1,count:1}}]).toArray()
 ]);
 const byStatus=countByStatus(counts);
 return {totalAppointments:counts.reduce((n,r)=>n+r.count,0),totalRevenue:cash(paid),paidTransactions:paid[0]?.count||0,byStatus,averageRating:ratings[0]?.average??null,ratingCount:ratings[0]?.count||0,monthly:periods.map(month=>({month,appointments:volume.find(x=>x._id===month)?.count||0,revenue:earnings.find(x=>x._id===month)?.revenue||0}))};
}
export async function globalAnalytics(){
 const db=getDatabase(),users=db.collection("users"),appts=db.collection("appointments"),payments=db.collection("payments"),periods=months(),start=since(periods);
 const [totalUsers,verifiedDoctors,activeAppointments,totalAppointments,paid,reviewPayments,roles,counts,earnings,volume,topSpecialties]=await Promise.all([
 users.countDocuments(),users.countDocuments(publicDoctorFilter),appts.countDocuments({status:{$in:["confirmed","in-progress"]}}),appts.countDocuments(),
 payments.aggregate([{$match:{status:"paid"}},sumGroup]).toArray(),payments.countDocuments({status:"review"}),
 users.aggregate([{$group:{_id:"$role",count:{$sum:1}}}]).toArray(),appts.aggregate([{$group:{_id:effectiveStatus,count:{$sum:1}}}]).toArray(),
 payments.aggregate([{$match:{status:"paid",validatedAt:{$gte:start}}},monthlyRevenue]).toArray(),appts.aggregate([{$match:{paymentStatus:"paid",startAt:{$gte:start}}},monthlyGroup("$startAt")]).toArray(),
 appts.aggregate([{$match:{paymentStatus:"paid"}},{$lookup:{from:"users",localField:"doctorId",foreignField:"_id",as:"doctor"}},{$unwind:{path:"$doctor",preserveNullAndEmptyArrays:true}},{$group:{_id:{$ifNull:["$doctor.application.department","Unassigned"]},count:{$sum:1}}},{$sort:{count:-1,_id:1}},{$limit:10}]).toArray()
 ]);
 return {totalUsers,verifiedDoctors,activeAppointments,totalAppointments,totalRevenue:cash(paid),paidTransactions:paid[0]?.count||0,reviewPayments,byRole:countByStatus(roles),byStatus:countByStatus(counts),topSpecialties:topSpecialties.map(s=>({department:s._id,count:s.count})),monthly:periods.map(month=>({month,appointments:volume.find(x=>x._id===month)?.count||0,revenue:earnings.find(x=>x._id===month)?.revenue||0}))};
}
function pageNumber(value){if(value===undefined)return 1;const n=Number(value);if(typeof value!=="string"||!/^\d+$/.test(value)||!Number.isSafeInteger(n)||n<1||n>10000)throw problem(400,"Invalid page.");return n}
export async function auditPayments(query){
 const page=pageNumber(query.page),limit=25,status=query.status;
 if(status!==undefined&&status!==""&&!["paid","review","initiated","initiating","init-error"].includes(status))throw problem(400,"Invalid payment status.");
 const filter=status?{status}:{},c=getDatabase().collection("payments");
 const [rows,total]=await Promise.all([c.find(filter,{projection:{gatewayUrl:0,validationId:0}}).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).toArray(),c.countDocuments(filter)]);
 return {payments:rows.map(p=>({id:String(p._id),tranId:p.tranId,appointmentId:String(p.appointmentId),patientId:String(p.patientId),doctorId:String(p.doctorId),amount:p.amount,currency:p.currency,status:p.status,reviewReason:p.reviewReason,createdAt:p.createdAt,validatedAt:p.validatedAt})),page,total,totalPages:Math.ceil(total/limit)};
}
export async function auditAppointments(query){
 const page=pageNumber(query.page),limit=25,status=query.status;
 if(status!==undefined&&status!==""&&!["pending","confirmed","in-progress","completed","cancelled"].includes(status))throw problem(400,"Invalid appointment status.");
 const now=new Date();
 const filter=status==="cancelled"?{$or:[{status:"cancelled"},{status:"pending",holdUntil:{$lte:now}}]}:status==="pending"?{status:"pending",holdUntil:{$gt:now}}:status?{status}:{},c=getDatabase().collection("appointments");
 const [rows,total]=await Promise.all([c.find(filter,{projection:{consultation:0,symptoms:0}}).sort({startAt:-1}).skip((page-1)*limit).limit(limit).toArray(),c.countDocuments(filter)]);
 return {appointments:rows.map(a=>({id:String(a._id),patientName:a.patientName,doctorName:a.doctorName,clinic:a.clinic,date:a.date,startTime:a.startTime,mode:a.mode,fee:a.fee,status:a.status==="pending"&&a.holdUntil<=new Date()?"cancelled":a.status,paymentStatus:a.paymentStatus})),page,total,totalPages:Math.ceil(total/limit)};
}
