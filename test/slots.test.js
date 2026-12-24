import test from "node:test";
import assert from "node:assert/strict";
import {parseSlot,overlapFilter} from "../src/modules/slots/slots.service.js";
const input={date:"2030-01-02",startTime:"10:00",endTime:"10:30",fee:800,mode:"online",doctorId:"injected"};
const now=new Date("2030-01-01T00:00:00Z");
test("slot uses Dhaka time and ignores injected identity",()=>{
 const slot=parseSlot(input,now);assert.equal(slot.startAt.toISOString(),"2030-01-02T04:00:00.000Z");assert.equal(slot.doctorId,undefined);
});
test("slot rejects past dates, invalid dates, invalid fee and backwards time",()=>{
 for(const b of [{date:"2030-02-30"},{date:"2029-12-31"},{fee:"100"},{fee:-1},{endTime:"09:00"},{mode:"unknown"},{date:"2031-01-01"}])assert.throws(()=>parseSlot({...input,...b},now),{status:400});
});
test("half-open overlap permits adjacent slots",()=>{
 const {startAt,endAt}=parseSlot(input,now);assert.deepEqual(overlapFilter("doc",startAt,endAt,"edit"),{doctorId:"doc",startAt:{$lt:endAt},endAt:{$gt:startAt},_id:{$ne:"edit"}});
});
