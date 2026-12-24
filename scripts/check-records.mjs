import assert from "node:assert/strict";
import {ObjectId} from "mongodb";
import {randomUUID} from "node:crypto";
import {connectDatabase,getDatabase,closeDatabase} from "../src/config/db.js";
import {env} from "../src/config/env.js";
import {saveSlot} from "../src/modules/slots/slots.service.js";
import {reserve} from "../src/modules/appointments/appointments.service.js";
import {startPayment,confirmPayment} from "../src/modules/payments/payments.service.js";
import {invoiceData,invoicePdf,paymentHistory} from "../src/modules/payments/history.service.js";
import {operatorQueue,consultationDetail,setAttendance,transition,saveConsultation} from "../src/modules/consultations/consultations.service.js";
import {addFavorite,removeFavorite,favorites} from "../src/modules/favorites/favorites.service.js";
import {ownReview,submitReview,publicReviews} from "../src/modules/reviews/reviews.service.js";
import {operatorAnalytics,globalAnalytics,auditPayments,auditAppointments} from "../src/modules/analytics/analytics.service.js";
if(!env.mongoUri||env.dbName!=="caresync"||process.env.NODE_ENV==="production")throw new Error("Use your dedicated CareSync development database.");
const doctorId=new ObjectId(),patientId=new ObjectId(),otherId=new ObjectId(),doctor={id:String(doctorId),role:"operator"},patient={id:String(patientId),name:"Fictional patient",role:"patient"},other={id:String(otherId),role:"patient"};
try{
 await connectDatabase();const db=getDatabase();
 await db.collection("users").insertOne({_id:doctorId,email:randomUUID()+"@example.test",name:"Temporary records doctor",role:"operator",status:"active",verificationStatus:"approved",verified:true,application:{revision:randomUUID(),registrationNumber:"DEMO-TEST",clinic:"Example clinic",city:"Dhaka",department:"Cardiology",fee:800}});
 const date=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(Date.now()+2*86400000));
 const slot=await saveSlot(doctor.id,{date,startTime:"10:00",endTime:"10:30",fee:800,mode:"online"});
 const a=await reserve(patient,{slotId:slot.id,symptoms:"Fictional test only"});
 await assert.rejects(submitReview(patient.id,a.id,{rating:5}),{status:403});
 const p=await startPayment(patient.id,a.id,async()=>"https://sandbox.sslcommerz.com/test",()=>({}));
 const val=randomUUID();
 await confirmPayment(p.tranId,val,async()=>({tran_id:p.tranId,val_id:val,status:"VALID",amount:"800.00",currency_type:"BDT",risk_level:"0"}));
 const [payment]=await paymentHistory(patient.id);assert.equal(payment.status,"paid");assert.equal((await paymentHistory(other.id)).length,0);
 await assert.rejects(invoiceData(other.id,payment.id),{status:404});
 const invoice=await invoiceData(patient.id,payment.id);assert.equal(invoice.registrationNumber,"DEMO-TEST");assert.equal(invoice.total,800);assert.ok(invoicePdf(invoice).toString().startsWith("%PDF-1.4"));
 assert.equal((await operatorQueue(doctor.id)).length,1);
 await assert.rejects(consultationDetail(other,a.id),{status:404});
 await assert.rejects(transition(doctor.id,a.id,"in-progress"),{status:409});
 await setAttendance(doctor.id,a.id,"present");await transition(doctor.id,a.id,"in-progress");
 await saveConsultation(doctor.id,a.id,{privateNotes:"PRIVATE TEST",sharedNotes:"Fictional summary",prescription:"Fictional record only",meetingUrl:"https://example.test/meeting"});
 const draft=await consultationDetail(patient,a.id);assert.equal(draft.privateNotes,undefined);assert.equal(draft.sharedNotes,"");
 await transition(doctor.id,a.id,"completed");const completed=await consultationDetail(patient,a.id);assert.equal(completed.sharedNotes,"Fictional summary");assert.equal(completed.privateNotes,undefined);
 await assert.rejects(saveConsultation(doctor.id,a.id,{sharedNotes:"change"}),{status:409});
 await addFavorite(patient.id,doctor.id);await addFavorite(patient.id,doctor.id);assert.equal((await favorites(patient.id)).length,1);await removeFavorite(patient.id,doctor.id);assert.equal((await favorites(patient.id)).length,0);
 assert.equal((await ownReview(patient.id,a.id)).eligible,true);await submitReview(patient.id,a.id,{rating:5,comment:"Test review"});
 await assert.rejects(submitReview(patient.id,a.id,{rating:4}),{status:409});
 const [review]=await publicReviews(doctor.id);assert.equal(review.rating,5);assert.equal(review.patientId,undefined);
 const metrics=await operatorAnalytics(doctor.id);assert.equal(metrics.totalRevenue,800);assert.equal(metrics.totalAppointments,1);assert.equal(metrics.averageRating,5);assert.equal(metrics.monthly.length,12);
 const admin=await globalAnalytics();assert.ok(admin.totalRevenue>=800);assert.ok((await auditPayments({})).payments.every(p=>p.validationId===undefined));assert.ok((await auditAppointments({})).appointments.every(a=>a.symptoms===undefined));
 console.log("PASS invoices, ownership, consultation stages and privacy, favorites, verified reviews and analytics (mock gateway)");
}finally{
 try{const db=getDatabase();for(const name of ["payments","appointments","slots","favorites","reviews"])await db.collection(name).deleteMany({doctorId});await db.collection("users").deleteOne({_id:doctorId})}catch{}
 await closeDatabase();
}
