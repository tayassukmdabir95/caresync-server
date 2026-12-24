import {randomUUID} from "node:crypto";
import {once} from "node:events";
import assert from "node:assert/strict";
import app from "../src/app.js";
import {env} from "../src/config/env.js";
import {connectDatabase,getDatabase,closeDatabase} from "../src/config/db.js";
import {hashPassword} from "../src/lib/password.js";
if(!env.mongoUri||env.dbName!=="caresync"||process.env.NODE_ENV==="production")throw new Error("Use the CareSync development database.");
let server;const ids=[],email=randomUUID()+"@example.test";
try{
 await connectDatabase();const db=getDatabase();
 server=app.listen(0,"127.0.0.1");await once(server,"listening");
 const base="http://127.0.0.1:"+server.address().port+"/api";
 const call=(path,method="GET",body,cookie)=>fetch(base+path,{method,headers:{...(body&&{"Content-Type":"application/json"}),...(cookie&&{Cookie:cookie})},...(body&&{body:JSON.stringify(body)})});
 const result=await call("/support/tickets","POST",{name:"Temporary test",email,subject:"Support test",message:"Fictional integration test only",status:"resolved"});
 assert.equal(result.status,201);const {ticket}=await result.json();assert.equal(ticket.status,"open");
 assert.equal(ticket.reference.length,48);
 const tracked=await (await call("/support/tickets/track","POST",{reference:ticket.reference})).json();
 assert.equal(tracked.ticket.status,"open");assert.equal(tracked.ticket.email,undefined);
 assert.equal((await call("/support/tickets/track","POST",{reference:"0".repeat(48)})).status,404);
 assert.equal((await call("/admin/tickets")).status,401);
 async function account(role){
  const username=randomUUID()+"@example.test",password="Test"+randomUUID();
  const {insertedId}=await db.collection("users").insertOne({name:"Temporary "+role,email:username,passwordHash:await hashPassword(password),role,status:"active",photoURL:""});ids.push(insertedId);
  const res=await call("/auth/login","POST",{email:username,password});assert.equal(res.status,200);
  return res.headers.getSetCookie().find(x=>x.startsWith("accessToken=ey")).split(";")[0];
 }
 const patient=await account("patient"),admin=await account("admin");
 assert.equal((await call("/admin/tickets","GET",undefined,patient)).status,403);
 const row=await db.collection("supportTickets").findOne({email});
 const list=await call("/admin/tickets?status=open","GET",undefined,admin);assert.equal(list.status,200);
 assert.equal(JSON.stringify(await list.json()).includes("referenceHash"),false);
 assert.equal((await call("/admin/tickets/"+row._id,"PATCH",{status:"resolved"},patient)).status,403);
 assert.equal((await call("/admin/tickets/"+row._id,"PATCH",{status:"bad"},admin)).status,400);
 assert.equal((await call("/admin/tickets/"+row._id,"PATCH",{status:"resolved"},admin)).status,200);
 const after=await (await call("/support/tickets/track","POST",{reference:ticket.reference})).json();assert.equal(after.ticket.status,"resolved");
 console.log("PASS ticket submission, private tracking, admin review and role enforcement");
}finally{
 server?.close();
 if(ids.length){await getDatabase().collection("sessions").deleteMany({userId:{$in:ids}});await getDatabase().collection("users").deleteMany({_id:{$in:ids}});}
 try{await getDatabase().collection("supportTickets").deleteMany({email});}catch{}
 await closeDatabase();
}
