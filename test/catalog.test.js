import test from "node:test";
import assert from "node:assert/strict";
import {doctorView,publicDoctorFilter} from "../src/modules/catalog/catalog.service.js";
test("public profile excludes private account fields and credential",()=>{
 const data=doctorView({_id:"123",name:"Sample",email:"secret",passwordHash:"private",application:{department:"Cardiology",credential:"private",fee:800}});
 assert.equal(data.department,"Cardiology");assert.equal(data.fee,800);assert.equal(data.email,undefined);assert.equal(data.credential,undefined);assert.equal(data.ratingAverage,null);
 assert.deepEqual([publicDoctorFilter.status,publicDoctorFilter.verificationStatus,publicDoctorFilter.verified],["active","approved",true]);
});
