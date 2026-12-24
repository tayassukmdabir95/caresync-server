import test from "node:test";
import assert from "node:assert/strict";
import {validateTicket,validateStatus} from "../src/modules/support/support.service.js";
const valid={name:"Example Patient",email:" TEST@EXAMPLE.TEST ",subject:"Booking question",message:"How can I find appointments?"};
test("support input normalizes only allowed fields",()=>{
 assert.deepEqual(validateTicket({...valid,status:"resolved",role:"admin"}),{...valid,email:"test@example.test"});
});
test("support rejects malformed or excessive fields",()=>{
 for(const bad of [{email:"bad"},{email:["a@b.co"]},{name:"a"},{subject:""},{message:"short"},{message:"x".repeat(2001)}])assert.throws(()=>validateTicket({...valid,...bad}),{status:400});
});
test("support accepts only known review statuses",()=>{
 for(const status of ["open","in-progress","resolved"])assert.equal(validateStatus(status),status);
 assert.throws(()=>validateStatus({$ne:null}),{status:400});
});
