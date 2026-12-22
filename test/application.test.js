import test from "node:test";
import assert from "node:assert/strict";
import {applicationFields} from "../src/modules/doctors/doctors.service.js";
test("application validates numbers and strips privileged fields",()=>{
 const body={registrationNumber:"DEMO",qualification:"MBBS",department:"Cardiology",clinic:"Sample Clinic",city:"Dhaka",bio:"Sample",experience:4,fee:500,credential:Buffer.from("%PDF-1.4 sample").toString("base64"),verified:true};
 const result=applicationFields(body);
 assert.equal(result.verified,undefined);
 assert.equal(result.credentialType,"application/pdf");
 assert.equal(applicationFields({...body,fee:-1}),null);
});
