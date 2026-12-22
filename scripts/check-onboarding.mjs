import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import app from "../src/app.js";
import {env} from "../src/config/env.js";
import {connectDatabase,getDatabase,closeDatabase} from "../src/config/db.js";
import {hashPassword} from "../src/lib/password.js";

if (env.dbName!=="caresync" || !env.mongoUri || process.env.NODE_ENV==="production") throw new Error("Use the CareSync development DB.");
const ids=[];
let server;
try {
 await connectDatabase();
 const db=getDatabase(),users=db.collection("users");
 server=app.listen(0,"127.0.0.1");await once(server,"listening");
 const base="http://127.0.0.1:"+server.address().port+"/api";
 const password="Local"+randomUUID(),hash=await hashPassword(password);
 async function request(path,method="GET",data,cookie=""){
  return fetch(base+path,{method,headers:{"Content-Type":"application/json",Cookie:cookie},...(data&&{body:JSON.stringify(data)})});
 }
 async function make(role){
  const email=randomUUID()+"@example.test";
  const {insertedId}=await users.insertOne({name:"Temporary "+role,email,role,status:"active",passwordHash:hash,photoURL:"",...(role==="operator"&&{verificationStatus:"pending"})});
  ids.push(insertedId);
  const response=await request("/auth/login","POST",{email,password});
  assert.equal(response.status,200);
  return {id:insertedId,cookie:response.headers.getSetCookie().find(v=>v.startsWith("accessToken=ey")).split(";")[0]};
 }
 const patient=await make("patient"),doctor=await make("operator"),admin=await make("admin");
 const edit={name:"Temporary updated",bio:"Demo bio",phone:"+8801234567",photoURL:"",role:"admin"};
 let response=await request("/users/me","PATCH",edit,patient.cookie);
 assert.equal(response.status,200);
 assert.equal((await response.json()).user.role,"patient");
 assert.equal((await users.findOne({_id:patient.id})).bio,"Demo bio");
 assert.equal((await request("/users/me/avatar","POST",{image:"not-an-image"},patient.cookie)).status,400);
 assert.equal((await request("/doctors/application/me","GET",undefined,patient.cookie)).status,403);
 console.log("PASS profile editing, protected fields and upload validation");
 const body={registrationNumber:"DEMO-"+randomUUID(),qualification:"MBBS (demo)",department:"Cardiology",clinic:"Demo Clinic",city:"Dhaka",bio:"Fictional doctor.",experience:3,fee:800,credential:Buffer.from("%PDF-1.4 fictional test").toString("base64")};
 response=await request("/doctors/application","POST",body,doctor.cookie);
 assert.equal(response.status,201);
 const {doctor:row}=await response.json();
 assert.equal(row.application.credential,undefined);
 const path="/admin/doctors/"+doctor.id;
 assert.equal((await request(path+"/credential","GET",undefined,patient.cookie)).status,403);
 response=await request(path+"/credential","GET",undefined,admin.cookie);
 assert.equal(response.status,200);
 assert.equal(Buffer.from(await response.arrayBuffer()).toString("base64"),body.credential);
 const decision={decision:"approved",note:"Demo reviewed",revision:row.application.revision};
 assert.equal((await request(path+"/review","PATCH",{...decision,revision:"stale"},admin.cookie)).status,409);
 assert.equal((await request(path+"/review","PATCH",{...decision,decision:"rejected"},admin.cookie)).status,200);
 response=await request("/doctors/application","POST",body,doctor.cookie);
 assert.equal(response.status,201);
 decision.revision=(await response.json()).doctor.application.revision;
 assert.equal((await request(path+"/review","PATCH",decision,admin.cookie)).status,200);
 assert.equal((await request(path+"/badge","PATCH",{verified:false},admin.cookie)).status,200);
 assert.equal((await request(path+"/badge","PATCH",{verified:true},admin.cookie)).status,200);
 assert.equal((await request("/doctors/application","POST",body,doctor.cookie)).status,409);
 console.log("PASS private credentials, rejection, resubmission, approval and badge");
 assert.equal((await request("/admin/users/"+doctor.id,"PATCH",{status:"suspended"},admin.cookie)).status,200);
 assert.equal((await request("/auth/me","GET",undefined,doctor.cookie)).status,401);
 assert.equal((await request("/admin/users/"+doctor.id,"PATCH",{status:"active"},admin.cookie)).status,200);
 assert.equal((await request("/admin/users/"+patient.id,"PATCH",{role:"operator"},admin.cookie)).status,200);
 assert.equal((await request("/auth/me","GET",undefined,patient.cookie)).status,401);
 assert.equal((await request("/admin/users/"+admin.id,"PATCH",{role:"patient"},admin.cookie)).status,400);
 console.log("PASS suspension, reactivation, role changes and revocation");
}finally{
 server?.close();
 if(ids.length){const db=getDatabase();await db.collection("sessions").deleteMany({userId:{$in:ids}});await db.collection("users").deleteMany({_id:{$in:ids}});}
 await closeDatabase();
}
