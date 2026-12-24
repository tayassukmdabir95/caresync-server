import test from "node:test";
import assert from "node:assert/strict";
import {parseSearch} from "../src/modules/catalog/search.js";
test("compound search combines eligibility, literal keyword, fee range and pagination",()=>{
 const {filter,sort,page,limit}=parseSearch({q:"mina.*",department:"Cardiology",city:"Dhaka",minFee:"500",maxFee:"1200",page:"2",limit:"6",sort:"fee-asc"});
 assert.equal(filter.verified,true);assert.equal(filter.$or[0].name.$regex,"mina\\.\\*");
 assert.deepEqual(filter["application.fee"],{$gte:500,$lte:1200});
 assert.equal(filter["application.city"].$regex,"^Dhaka$");assert.equal(sort["application.fee"],1);assert.equal(page,2);assert.equal(limit,6);
});
test("invalid pagination, array parameters and fee ranges are rejected",()=>{
 for(const q of [{limit:"999"},{page:"0"},{page:"1e3"},{minFee:"800",maxFee:"500"},{q:["abc"]},{sort:"constructor"}])assert.throws(()=>parseSearch(q),{status:400});
});
