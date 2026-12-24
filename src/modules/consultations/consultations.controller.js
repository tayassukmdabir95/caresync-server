import {handler,problem} from "../../lib/domain.js";
import {operatorQueue,consultationDetail,setAttendance,transition,saveConsultation} from "./consultations.service.js";
import {textPdf} from "../../lib/pdf.js";
export const queue=handler(async(req,res)=>res.json({appointments:await operatorQueue(req.user.id)}));
export const detail=handler(async(req,res)=>res.json({consultation:await consultationDetail(req.user,req.params.id)}));
export const attendance=handler(async(req,res)=>res.json({consultation:await setAttendance(req.user.id,req.params.id,req.body?.attendance)}));
export const stage=handler(async(req,res)=>res.json({consultation:await transition(req.user.id,req.params.id,req.body?.status)}));
export const notes=handler(async(req,res)=>res.json({consultation:await saveConsultation(req.user.id,req.params.id,req.body)}));
export const download=handler(async(req,res)=>{
 const c=await consultationDetail(req.user,req.params.id);
 if(c.status!=="completed")throw problem(409,"Visit documents are available after completion.");
 const data=textPdf("Consultation summary",["Educational prototype - not a real prescription","Specialist: "+c.doctorName,"Registration: "+(c.doctorRegistrationNumber||"Not recorded"),"Visit date: "+c.date,"Appointment: "+c.id,"","Shared notes:",c.sharedNotes||"Not provided","","Specialist-entered prescription:",c.prescription||"Not provided"]);
 res.set("Content-Type","application/pdf").set("Content-Disposition",'attachment; filename="caresync-visit-'+c.id+'.pdf"').send(data);
});
