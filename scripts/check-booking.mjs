import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {ObjectId} from "mongodb";
import {connectDatabase,getDatabase,closeDatabase} from "../src/config/db.js";
import {env} from "../src/config/env.js";
import {saveSlot,removeSlot,publicSlots} from "../src/modules/slots/slots.service.js";
import {reserve,cancelAppointment,ownAppointment} from "../src/modules/appointments/appointments.service.js";
import {startPayment,confirmPayment,paymentStatus} from "../src/modules/payments/payments.service.js";
if(!env.mongoUri||env.dbName!=="caresync"||process.env.NODE_ENV==="production")throw new Error("Use a dedicated CareSync development database.");
const v1=randomUUID(),v2=randomUUID();
const doctorId=new ObjectId(),otherId=new ObjectId(),p1={id:String(new ObjectId()),name:"Test patient one"},p2={id:String(new ObjectId()),name:"Test patient two"};
const date=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(Date.now()+86400000*2));
const fields={date,startTime:"10:00",endTime:"10:30",fee:800,mode:"online"};
const config=()=>({}),gateway=async()=> "https://sandbox.sslcommerz.com/test-session";
const payload=(tranId,valId,overrides={})=>({tran_id:tranId,val_id:valId,status:"VALID",amount:"800.00",currency_type:"BDT",risk_level:"0",...overrides});
try{
 await connectDatabase();const db=getDatabase();
 for(const _id of [doctorId,otherId])await db.collection("users").insertOne({_id,name:"Temporary booking test",email:randomUUID()+"@example.test",role:"operator",status:"active",verificationStatus:"approved",verified:true,application:{revision:randomUUID(),clinic:"Fictional clinic",city:"Dhaka"}});
 const race=await Promise.allSettled([saveSlot(String(doctorId),fields),saveSlot(String(doctorId),{...fields,startTime:"10:15",endTime:"10:45"})]);
 assert.equal(race.filter(x=>x.status==="fulfilled").length,1);
 assert.equal(race.filter(x=>x.status==="rejected")[0].reason.status,409);
 const slot=race.find(x=>x.status==="fulfilled").value;
 const next=await saveSlot(String(doctorId),{...fields,startTime:slot.endTime,endTime:"11:15"});
 await assert.rejects(removeSlot(String(otherId),slot.id),{status:409});
 assert.equal((await publicSlots(String(doctorId))).length,2);
 const contenders=await Promise.allSettled([reserve(p1,{slotId:slot.id,symptoms:"Test"}),reserve(p2,{slotId:slot.id})]);
 assert.equal(contenders.filter(x=>x.status==="fulfilled").length,1);
 assert.equal(contenders.filter(x=>x.status==="rejected")[0].reason.status,409);
 const a=contenders.find(x=>x.status==="fulfilled").value,owner=contenders[0].status==="fulfilled"?p1:p2,other=owner===p1?p2:p1;
 await assert.rejects(ownAppointment(other.id,a.id),{status:404});
 await assert.rejects(saveSlot(String(doctorId),fields,slot.id),{status:409});
 const payment=await startPayment(owner.id,a.id,gateway,config);
 const second=await startPayment(owner.id,a.id,gateway,config);assert.equal(second.tranId,payment.tranId);
 await assert.rejects(confirmPayment(payment.tranId,v1,async()=>payload(payment.tranId,v1,{amount:"1.00"})),{status:400});
 const confirmations=await Promise.all([confirmPayment(payment.tranId,v1,async()=>payload(payment.tranId,v1)),confirmPayment(payment.tranId,v1,async()=>payload(payment.tranId,v1))]);
 assert.deepEqual(confirmations,["paid","paid"]);assert.equal((await ownAppointment(owner.id,a.id)).status,"confirmed");
 assert.equal((await paymentStatus(owner.id,payment.tranId)).status,"paid");
 await assert.rejects(cancelAppointment(owner.id,a.id),{status:409});
 await assert.rejects(reserve(other,{slotId:slot.id}),{status:409});
 const pending=await reserve(p1,{slotId:next.id});
 const late=await startPayment(p1.id,pending.id,gateway,config);
 await cancelAppointment(p1.id,pending.id);
 const replacement=await reserve(p2,{slotId:next.id});
 assert.equal(await confirmPayment(late.tranId,v2,async()=>payload(late.tranId,v2)),"review");
 assert.equal((await ownAppointment(p2.id,replacement.id)).status,"pending");
 // Test expiry reopening a held slot without deleting booking history.
 await db.collection("slots").updateOne({_id:new ObjectId(next.id)},{$set:{holdUntil:new Date(0)}});
 await db.collection("appointments").updateOne({_id:new ObjectId(replacement.id)},{$set:{holdUntil:new Date(0)}});
 const after=await reserve(p1,{slotId:next.id});
 assert.equal((await ownAppointment(p2.id,replacement.id)).status,"cancelled");
 await cancelAppointment(p1.id,after.id);
 console.log("PASS concurrent overlap, booking collision, ownership, cancellation, expiry, idempotent payment validation and late-payment review (mock gateway)");
}finally{
 try{const db=getDatabase(),filter={doctorId:{$in:[doctorId,otherId]}};await db.collection("payments").deleteMany(filter);await db.collection("appointments").deleteMany(filter);await db.collection("slots").deleteMany(filter);await db.collection("users").deleteMany({_id:{$in:[doctorId,otherId]}})}catch{}
 await closeDatabase();
}
