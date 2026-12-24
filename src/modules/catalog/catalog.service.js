import {getDatabase} from "../../config/db.js";
import {ObjectId} from "mongodb";

export const publicDoctorFilter={
 role:"operator",status:"active",verificationStatus:"approved",verified:true,"application.revision":{$exists:true}
};
const publicProjection={
 name:1,photoURL:1,isDemo:1,ratingAverage:1,ratingCount:1,
 "application.department":1,"application.qualification":1,"application.clinic":1,"application.city":1,
 "application.bio":1,"application.experience":1,"application.fee":1,"application.registrationNumber":1
};
export const publicDoctorSort={ratingAverage:-1,ratingCount:-1,"application.experience":-1,_id:1};
export function doctorView(row){
 const a=row.application||{};
 return {id:String(row._id),name:row.name,photoURL:row.photoURL||"",department:a.department,qualification:a.qualification,clinic:a.clinic,city:a.city,bio:a.bio,experience:a.experience,fee:a.fee,registrationNumber:a.registrationNumber,verified:true,isDemo:!!row.isDemo,ratingAverage:row.ratingCount>0&&Number.isFinite(row.ratingAverage)?row.ratingAverage:null,ratingCount:row.ratingCount||0};
}
export function doctorCursor(filter=publicDoctorFilter){return getDatabase().collection("users").find(filter,{projection:publicProjection})}
export async function featured(){
 return (await doctorCursor().sort(publicDoctorSort).limit(4).toArray()).map(doctorView);
}
export async function doctorDetail(id){
 if(!/^[a-f0-9]{24}$/i.test(id))return null;
 const row=await getDatabase().collection("users").findOne({...publicDoctorFilter,_id:new ObjectId(id)},{projection:publicProjection});
 return row&&doctorView(row);
}
export async function listCatalog(kind){
 const rows=await getDatabase().collection(kind).find({},{projection:{name:1,slug:1,description:1,city:1,area:1,isDemo:1}}).sort({name:1,_id:1}).toArray();
 return rows.map(x=>({...x,id:String(x._id),_id:undefined}));
}
export async function catalogDetail(kind,slug){
 return (await listCatalog(kind)).find(x=>x.slug===slug)||null;
}
export async function statistics(){
 const db=getDatabase();
 const [specialists,departments,clinics]=await Promise.all([db.collection("users").countDocuments(publicDoctorFilter),db.collection("departments").countDocuments(),db.collection("clinics").countDocuments()]);
 return {specialists,departments,clinics};
}
