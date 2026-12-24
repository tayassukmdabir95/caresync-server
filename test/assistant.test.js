import test from "node:test";
import assert from "node:assert/strict";
import {parseQuestion,classifyOutput,recommend,geminiClassify} from "../src/modules/assistant/assistant.service.js";
const catalog=async()=>[{slug:"dermatology",name:"Dermatology"}];
test("assistant requires consent and excludes obvious contact details",()=>{
 for(const body of [{question:"test"},{question:"hi",consent:true},{question:"test x@example.test",consent:true}])assert.throws(()=>parseQuestion(body),{status:400});
});
test("urgent wording bypasses external API and database",async()=>{
 const result=await recommend({question:"I have chest pain",consent:true},{catalog:()=>assert.fail("Database called")});assert.equal(result.kind,"urgent");assert.equal(result.specialists.length,0);
});
test("classification permits only directory slugs and known response kinds",()=>{
 const departments=[{slug:"skin",name:"Skin"}];
 assert.equal(classifyOutput('{"kind":"department","department":"skin","advice":"untrusted"}',departments).department.slug,"skin");
 for(const raw of ["invalid",'{"kind":"department","department":"fake"}','{"kind":"prescription"}'])assert.equal(classifyOutput(raw,departments).kind,"general");
});
test("Gemini request uses header key and accepts validated classifier output",async()=>{
 const result=await geminiClassify("fictional rash",await catalog(),{key:"fake-test",model:"test-model",fetcher:async(url,opts)=>{
 assert.match(url,/test-model:generateContent$/);assert.equal(opts.headers["x-goog-api-key"],"fake-test");assert.ok(!url.includes("fake-test"));
 return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"kind":"department","department":"dermatology"}'}]}}]})};
 }});assert.equal(result.department.slug,"dermatology");
});
test("recommendations use directory data, not generated names or advice",async()=>{
 const result=await recommend({question:"Fictional skin rash",consent:true},{catalog,classify:async()=>({kind:"department",department:{slug:"dermatology",name:"fake"}}),findDoctors:async d=>{assert.equal(d.name,"Dermatology");return [{id:"real",name:"Demo specialist",passwordHash:"secret"}]}});
 assert.equal(result.department.name,"Dermatology");assert.equal(result.specialists[0].id,"real");assert.equal(result.specialists[0].passwordHash,undefined);
});
test("unavailable model returns a safe error",async()=>assert.rejects(()=>geminiClassify("question",[],{key:"test",fetcher:async()=>({ok:false})}),{status:503}));
