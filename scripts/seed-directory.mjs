import {connectDatabase,getDatabase,closeDatabase} from "../src/config/db.js";
import {env} from "../src/config/env.js";
import {randomUUID} from "node:crypto";
if(!env.mongoUri || env.dbName!=="caresync" || process.env.NODE_ENV==="production") throw new Error("Use the local CareSync development environment.");
const samples=[
 ["Dr. Nabila Hasan (Demo)","Cardiology","Shapla Care Centre","Dhaka",8,900],
 ["Dr. Adil Karim (Demo)","Neurology","Bayview Specialist Clinic","Chattogram",11,1200],
 ["Dr. Tasnim Noor (Demo)","Pediatrics","Shapla Care Centre","Dhaka",5,650],
 ["Dr. Samiha Islam (Demo)","Dermatology","Bayview Specialist Clinic","Chattogram",7,800],
 ["Dr. Farhan Kabir (Demo)","Orthopedics","Shapla Care Centre","Dhaka",9,1000],
 ["Dr. Ishrat Chowdhury (Demo)","General Medicine","Bayview Specialist Clinic","Chattogram",4,500],
];
try{
 await connectDatabase();const users=getDatabase().collection("users");
 for(const [i,[name,department,clinic,city,experience,fee]] of samples.entries()){
  const email="directory-sample-"+(i+1)+"@example.test";
  await users.updateOne({email},{$setOnInsert:{name,email,role:"operator",status:"active",verificationStatus:"approved",verified:true,isDemo:true,photoURL:"",createdAt:new Date(),
    application:{registrationNumber:"DEMO-DIRECTORY-"+(i+1),qualification:"MBBS · "+department+" (demo)",department,clinic,city,experience,fee,bio:"Fictional directory entry for testing the CareSync assignment. No real medical services are offered.",revision:randomUUID(),submittedAt:new Date()}}},{upsert:true});
 }
 console.log("Six fictional directory records available. Existing accounts are unchanged.");
}finally{await closeDatabase()}
