import test from "node:test";
import assert from "node:assert/strict";
import {parseBooking,appointmentView} from "../src/modules/appointments/appointments.service.js";
test("booking accepts only slot and short symptom text",()=>{
 const d=parseBooking({slotId:"123456789012345678901234",symptoms:"  Test  ",fee:0,patientId:"fake"});assert.equal(d.symptoms,"Test");assert.equal(d.fee,undefined);assert.throws(()=>parseBooking({slotId:"bad"}),{status:400});
});
test("expired pending appointment renders cancelled without leaking patient identity",()=>{
 const a=appointmentView({_id:"id",slotId:"s",doctorId:"d",patientId:"private",status:"pending",holdUntil:new Date(0)},new Date(100));assert.equal(a.status,"cancelled");assert.equal(a.patientId,undefined);
});
