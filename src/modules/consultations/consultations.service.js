import {getDatabase,transaction} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {appointmentView} from "../appointments/appointments.service.js";
const fields={patientName:1,patientId:1,doctorId:1,slotId:1,doctorName:1,clinic:1,city:1,date:1,startTime:1,endTime:1,startAt:1,endAt:1,status:1,paymentStatus:1,mode:1,fee:1,symptoms:1,attendance:1,startedAt:1,completedAt:1,consultation:1};
const stages=["confirmed","in-progress","completed"];
export function consultationView(a,operator=false){
 const c=a.consultation||{};
 return {...appointmentView(a),...(operator?{patientName:a.patientName,patientId:String(a.patientId),privateNotes:c.privateNotes||""}:{}),attendance:a.attendance||"not-marked",startedAt:a.startedAt,completedAt:a.completedAt,sharedNotes:a.status==="completed"||operator?c.sharedNotes||"":"",prescription:a.status==="completed"||operator?c.prescription||"":"",meetingUrl:["in-progress","confirmed"].includes(a.status)&&a.mode==="online"?c.meetingUrl||"":"",doctorRegistrationNumber:a.doctorRegistrationNumber||""};
}
export function parseConsultation(body){
 const out={};
 for(const [name,max] of [["privateNotes",4000],["sharedNotes",4000],["prescription",4000],["meetingUrl",1000]]){
  if(body?.[name]===undefined)continue;const v=body[name];
  if(typeof v!=="string"||v.trim().length>max)throw problem(400,"Invalid "+name+".");
  if(name==="meetingUrl"&&v.trim()){
   let u;try{u=new URL(v.trim())}catch{throw problem(400,"Enter a valid HTTPS meeting URL.")}
   if(u.protocol!=="https:"||u.username||u.password)throw problem(400,"Enter a valid HTTPS meeting URL.");
  }
  out[name]=v.trim();
 }
 if(!Object.keys(out).length)throw problem(400,"No consultation fields provided.");
 return out;
}
async function operatorBooking(db,session,userId,id){
 const doctorId=objectId(userId),_id=objectId(id);
 const a=await db.collection("appointments").findOne({_id,doctorId,paymentStatus:"paid",status:{$in:stages}},{session});
 if(!a)throw problem(404,"Consultation not found.");
 return a;
}
export async function operatorQueue(userId){
 const rows=await getDatabase().collection("appointments").find({doctorId:objectId(userId),paymentStatus:"paid",status:{$in:stages}},{projection:fields}).sort({startAt:1}).limit(300).toArray();
 return rows.map(a=>consultationView(a,true));
}
export async function consultationDetail(user,id){
 const filter={_id:objectId(id),paymentStatus:"paid",status:{$in:stages},[user.role==="operator"?"doctorId":"patientId"]:objectId(user.id)};
 const a=await getDatabase().collection("appointments").findOne(filter,{projection:{...fields,doctorRegistrationNumber:1}});
 if(!a)throw problem(404,"Consultation not found.");
 const output=consultationView(a,user.role==="operator");
 if(user.role==="operator"){
  const history=await getDatabase().collection("appointments").find({doctorId:a.doctorId,patientId:a.patientId,status:"completed",_id:{$ne:a._id}},{projection:{date:1,symptoms:1,"consultation.sharedNotes":1,"consultation.prescription":1}}).sort({startAt:-1}).limit(15).toArray();
  output.history=history.map(h=>({id:String(h._id),date:h.date,symptoms:h.symptoms,sharedNotes:h.consultation?.sharedNotes||"",prescription:h.consultation?.prescription||""}));
 }
 return output;
}
export async function setAttendance(userId,id,attendance){
 if(attendance!=="present")throw problem(400,"Attendance must be present.");
 return transaction(async(db,session)=>{
  const a=await operatorBooking(db,session,userId,id);
  if(a.status!=="confirmed")throw problem(409,"Attendance can only be marked before the visit begins.");
  await db.collection("appointments").updateOne({_id:a._id,status:"confirmed"},{$set:{attendance:"present",attendanceAt:new Date(),updatedAt:new Date()}},{session});
  return consultationView({...a,attendance:"present"},true);
 });
}
export async function transition(userId,id,status){
 if(!["in-progress","completed"].includes(status))throw problem(400,"Invalid visit stage.");
 return transaction(async(db,session)=>{
  const a=await operatorBooking(db,session,userId,id);
  if(a.status===status)return consultationView(a,true);
  if(status==="in-progress"&&(a.status!=="confirmed"||a.attendance!=="present"))throw problem(409,"Mark attendance before starting the confirmed visit.");
  if(status==="completed"&&a.status!=="in-progress")throw problem(409,"Start the visit before completing it.");
  const now=new Date(),patch={status,updatedAt:now,[status==="in-progress"?"startedAt":"completedAt"]:now};
  await db.collection("appointments").updateOne({_id:a._id,status:a.status},{$set:patch},{session});
  return consultationView({...a,...patch},true);
 });
}
export async function saveConsultation(userId,id,body){
 const parsed=parseConsultation(body);
 return transaction(async(db,session)=>{
  const a=await operatorBooking(db,session,userId,id);
  if(a.status==="completed")throw problem(409,"Completed visit records are read-only.");
  if(a.status==="confirmed"&&Object.keys(parsed).some(k=>k!=="meetingUrl"))throw problem(409,"Start the visit before recording consultation notes.");
  if(parsed.meetingUrl&&a.mode!=="online")throw problem(400,"Meeting links are only for online visits.");
  const set=Object.fromEntries(Object.entries(parsed).map(([k,v])=>["consultation."+k,v]));
  await db.collection("appointments").updateOne({_id:a._id,status:a.status},{$set:{...set,updatedAt:new Date()}},{session});
  return consultationView({...a,consultation:{...a.consultation,...parsed}},true);
 });
}
