import {getDatabase,transaction} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {publicDoctorFilter} from "../catalog/catalog.service.js";
export function reviewInput(body){
 const rating=body?.rating,comment=body?.comment??"";
 if(!Number.isInteger(rating)||rating<1||rating>5)throw problem(400,"Choose a rating from 1 to 5.");
 if(typeof comment!=="string"||comment.trim().length>500)throw problem(400,"Feedback must be at most 500 characters.");
 return {rating,comment:comment.trim()};
}
const safe=r=>({id:String(r._id),rating:r.rating,comment:r.comment,createdAt:r.createdAt});
export async function ownReview(userId,id){
 const patientId=objectId(userId),appointmentId=objectId(id),db=getDatabase();
 const a=await db.collection("appointments").findOne({_id:appointmentId,patientId},{projection:{status:1,paymentStatus:1}});
 if(!a)throw problem(404,"Appointment not found.");
 const r=await db.collection("reviews").findOne({appointmentId,patientId});
 return {eligible:a.status==="completed"&&a.paymentStatus==="paid",review:r?safe(r):null};
}
export async function submitReview(userId,id,body){
 const patientId=objectId(userId),appointmentId=objectId(id),parsed=reviewInput(body);
 return transaction(async(db,session)=>{
  const a=await db.collection("appointments").findOne({_id:appointmentId,patientId,status:"completed",paymentStatus:"paid"},{session});
  if(!a)throw problem(403,"Only your completed paid consultations can be reviewed.");
  const users=db.collection("users"),doctor=await users.findOneAndUpdate({_id:a.doctorId,role:"operator"},{$inc:{reviewVersion:1}},{session,projection:{_id:1}});
  if(!doctor)throw problem(404,"Specialist unavailable.");
  const reviews=db.collection("reviews");
  if(await reviews.findOne({appointmentId},{session}))throw problem(409,"This appointment has already been reviewed.");
  const r={appointmentId,patientId,doctorId:a.doctorId,...parsed,createdAt:new Date()};
  const {insertedId}=await reviews.insertOne(r,{session});
  const [stats]=await reviews.aggregate([{$match:{doctorId:a.doctorId}},{$group:{_id:null,ratingAverage:{$avg:"$rating"},ratingCount:{$sum:1}}}],{session}).toArray();
  await users.updateOne({_id:a.doctorId},{$set:{ratingAverage:stats.ratingAverage,ratingCount:stats.ratingCount}},{session});
  return safe({...r,_id:insertedId});
 });
}
export async function publicReviews(id){
 const doctorId=objectId(id),db=getDatabase();
 if(!await db.collection("users").findOne({...publicDoctorFilter,_id:doctorId},{projection:{_id:1}}))throw problem(404,"Specialist unavailable.");
 return (await db.collection("reviews").find({doctorId}).sort({createdAt:-1}).limit(30).toArray()).map(safe);
}
