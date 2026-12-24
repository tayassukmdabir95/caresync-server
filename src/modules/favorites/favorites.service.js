import {getDatabase} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {doctorCursor,doctorView,publicDoctorFilter} from "../catalog/catalog.service.js";
export async function favorites(userId){
 const db=getDatabase(),patientId=objectId(userId);
 const saved=await db.collection("favorites").find({patientId}).sort({createdAt:-1}).limit(300).toArray();
 const docs=await doctorCursor({...publicDoctorFilter,_id:{$in:saved.map(s=>s.doctorId)}}).toArray(),map=new Map(docs.map(d=>[String(d._id),doctorView(d)]));
 return saved.map(s=>({doctorId:String(s.doctorId),doctor:map.get(String(s.doctorId))||null,createdAt:s.createdAt}));
}
export async function favoriteStatus(userId,id){
 return !!await getDatabase().collection("favorites").findOne({patientId:objectId(userId),doctorId:objectId(id)});
}
export async function addFavorite(userId,id){
 const db=getDatabase(),patientId=objectId(userId),doctorId=objectId(id);
 if(!await db.collection("users").findOne({...publicDoctorFilter,_id:doctorId},{projection:{_id:1}}))throw problem(404,"Specialist unavailable.");
 try{await db.collection("favorites").updateOne({patientId,doctorId},{$setOnInsert:{patientId,doctorId,createdAt:new Date()}},{upsert:true})}catch(e){if(e.code!==11000)throw e}
 return true;
}
export async function removeFavorite(userId,id){
 await getDatabase().collection("favorites").deleteOne({patientId:objectId(userId),doctorId:objectId(id)});return false;
}
