import {getDatabase} from "../../config/db.js";
import {objectId,problem} from "../../lib/domain.js";
import {textPdf} from "../../lib/pdf.js";
export const paymentView=(p,a)=>({id:String(p._id),tranId:p.tranId,appointmentId:String(p.appointmentId),amount:p.amount,currency:p.currency,status:p.status,createdAt:p.createdAt,validatedAt:p.validatedAt,doctorName:a?.doctorName??"Specialist",clinic:a?.clinic??"",date:a?.date??"",mode:a?.mode??"",appointmentStatus:a?.status??"unknown"});
export async function paymentHistory(userId){
 const db=getDatabase(),patientId=objectId(userId);
 const rows=await db.collection("payments").find({patientId}).sort({createdAt:-1}).limit(200).toArray();
 const apps=await db.collection("appointments").find({_id:{$in:rows.map(p=>p.appointmentId)},patientId}).project({doctorName:1,clinic:1,date:1,mode:1,status:1}).toArray();
 const map=new Map(apps.map(a=>[String(a._id),a]));
 return rows.map(p=>paymentView(p,map.get(String(p.appointmentId))));
}
export async function invoiceData(userId,id){
 const db=getDatabase(),patientId=objectId(userId),p=await db.collection("payments").findOne({_id:objectId(id),patientId});
 if(!p)throw problem(404,"Payment not found.");
 if(p.status!=="paid")throw problem(409,"An invoice is available only for verified paid transactions.");
 const a=await db.collection("appointments").findOne({_id:p.appointmentId,patientId,doctorId:p.doctorId});
 if(!a||a.paymentStatus!=="paid")throw problem(409,"Appointment payment is not confirmed.");
 const doctor=a.doctorRegistrationNumber?null:await db.collection("users").findOne({_id:a.doctorId},{projection:{"application.registrationNumber":1}});
 return {...paymentView(p,a),patientName:a.patientName,registrationNumber:a.doctorRegistrationNumber||doctor?.application?.registrationNumber||"Not recorded",registrationSource:a.doctorRegistrationNumber?"Recorded at booking":"Current profile (legacy booking)",startTime:a.startTime,endTime:a.endTime,consultationFee:p.amount,additionalFee:0,total:p.amount};
}
export function invoicePdf(d){
 return textPdf("Sandbox payment receipt",[
  "Educational prototype - not a real financial receipt","Receipt: "+d.tranId,"Payment verified: "+new Date(d.validatedAt||d.createdAt).toISOString(),"Patient: "+d.patientName,
  "Specialist: "+d.doctorName,"Registration: "+d.registrationNumber,"Registration source: "+d.registrationSource,"Clinic: "+d.clinic,
  "Appointment: "+d.appointmentId,"Visit: "+d.date+" "+d.startTime+" - "+d.endTime+" (Bangladesh time)","Mode: "+d.mode,"",
  "Consultation fee: BDT "+d.consultationFee.toFixed(2),"Additional fee: BDT "+d.additionalFee.toFixed(2),"Total paid: BDT "+d.total.toFixed(2),"Status: VERIFIED PAID"
 ]);
}
