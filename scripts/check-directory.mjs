import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {once} from "node:events";
import app from "../src/app.js";
import {hashPassword} from "../src/lib/password.js";
import {env} from "../src/config/env.js";
import {connectDatabase,getDatabase,closeDatabase} from "../src/config/db.js";

if(!env.mongoUri||env.dbName!=="caresync"||process.env.NODE_ENV==="production")throw new Error("Use your development database.");
const ids=[];let server;const catalogRows=[];
try {
 await connectDatabase();
 const users=getDatabase().collection("users"),tag="Check-"+randomUUID();
 const insert=async(fee,fields={})=>{
  const {insertedId}=await users.insertOne({name:tag,email:randomUUID()+"@example.test",role:"operator",status:"active",verified:true,verificationStatus:"approved",isDemo:true,
   application:{revision:randomUUID(),department:"Cardiology",city:"Dhaka",clinic:"Sample clinic",qualification:"Sample",bio:"Fictional test",experience:3,fee,credential:"PRIVATE"},...fields});
  ids.push(insertedId);return insertedId;
 };
 const a=await insert(600),b=await insert(900);
 const pending=await insert(700,{verificationStatus:"pending"});await insert(650,{status:"suspended"});await insert(800,{verified:false});await insert(500,{verificationStatus:"rejected"});
 server=app.listen(0,"127.0.0.1");await once(server,"listening");
 const base="http://127.0.0.1:"+server.address().port+"/api";
 const params=new URLSearchParams({q:tag,department:"Cardiology",city:"Dhaka",minFee:"500",maxFee:"1000",sort:"fee-asc",limit:"1"});
 let res=await fetch(base+"/doctors?"+params);assert.equal(res.status,200);let data=await res.json();
 assert.equal(data.total,2);assert.equal(data.totalPages,2);assert.equal(data.doctors[0].id,String(a));assert.equal(data.doctors[0].email,undefined);assert.equal(data.doctors[0].credential,undefined);
 params.set("page","2");data=await (await fetch(base+"/doctors?"+params)).json();assert.equal(data.doctors[0].id,String(b));
 params.set("maxFee","650");params.set("page","1");data=await (await fetch(base+"/doctors?"+params)).json();assert.equal(data.total,1);
 assert.equal((await fetch(base+"/doctors/"+pending)).status,404);
 assert.equal((await fetch(base+"/doctors/"+a)).status,200);
 assert.equal((await fetch(base+"/doctors?limit=0")).status,400);
 assert.equal((await fetch(base+"/admin/departments")).status,401);
 for(const path of ["/departments","/clinics","/doctors/featured","/doctors/metrics"])assert.equal((await fetch(base+path)).status,200);
 const email=randomUUID()+"@example.test",password="Local"+randomUUID();
 const {insertedId:adminId}=await users.insertOne({name:"Temporary catalog admin",email,passwordHash:await hashPassword(password),role:"admin",status:"active",photoURL:""});
 ids.push(adminId);
 const login=await fetch(base+"/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
 assert.equal(login.status,200);
 const cookie=login.headers.getSetCookie().find(x=>x.startsWith("accessToken=ey")).split(";")[0];
 const name="Catalog check "+randomUUID(),slug=name.toLowerCase().replaceAll(" ","-");
 for(const kind of ["departments","clinics"]){
  const data={name,description:"Test",city:"Dhaka",area:"Sample"};
  const headers={"Content-Type":"application/json",Cookie:cookie};
  const created=await fetch(base+"/admin/"+kind,{method:"POST",headers,body:JSON.stringify(data)});
  assert.equal(created.status,201);catalogRows.push({kind,slug});
  assert.equal((await fetch(base+"/admin/"+kind+"/"+slug,{method:"PATCH",headers,body:JSON.stringify({...data,description:"Updated"})})).status,200);
  const {item}=await (await fetch(base+"/"+kind+"/"+slug)).json();assert.equal(item.description,"Updated");
 }
 console.log("PASS compound query, fee sorting, pagination, visibility, privacy, catalog and admin access");
 console.log("PASS administrator catalog creation and editing");
}finally{
 server?.close();if(ids.length){await getDatabase().collection("sessions").deleteMany({userId:{$in:ids}});await getDatabase().collection("users").deleteMany({_id:{$in:ids}});}for(const {kind,slug} of catalogRows)await getDatabase().collection(kind).deleteOne({slug});await closeDatabase();
}
