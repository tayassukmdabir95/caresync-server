import { randomUUID } from "node:crypto";
import { connectDatabase, getDatabase, closeDatabase } from "../src/config/db.js";
import { env } from "../src/config/env.js";
import { hashPassword } from "../src/lib/password.js";
import { saveSlot } from "../src/modules/slots/slots.service.js";

const schedule = [
  ["2026-12-28","10:00","online"],
  ["2026-12-29","11:00","in-person"],
  ["2026-12-30","14:00","online"],
  ["2027-01-02","15:00","in-person"],
  ["2027-01-05","16:00","online"],
  ["2027-01-10","10:00","in-person"],
  ["2027-01-15","11:00","online"],
  ["2027-01-20","14:00","in-person"]
];
const profiles = [
  ["Ayesha Karim","Cardiology",900,8],
  ["Rehan Kabir","Neurology",1100,10],
  ["Anika Ahmed","Pediatrics",700,6],
  ["Rafi Islam","Dermatology",850,7],
  ["Nusrat Alam","Orthopedics",950,9],
  ["Farid Hasan","General Medicine",600,5]
];
const marker="caresync-demo-winter-2026-v1";
const eligible={role:"operator",isDemo:true,status:"active",verified:true,verificationStatus:"approved","application.revision":{$exists:true}};
const applying=process.argv[2]==="--apply";
const counts={operatorsAdded:0,slotsAdded:0,existing:0,expired:0,conflicts:0};
async function main(){
  if(!env.mongoUri || env.dbName!=="caresync" || process.env.NODE_ENV==="production" || (process.argv[2]&&!applying))
    throw Error("Use your local server folder with the isolated caresync demo database. Use --apply to write.");
  if(!schedule.some(([d,t])=>Date.parse(d+"T"+t+":00+06:00")>Date.now()))throw Error("All schedule dates have passed. No changes made.");
  await connectDatabase();
  const db=getDatabase(),users=db.collection("users"),slots=db.collection("slots");
  const primary=await users.findOne({...eligible,email:"operator@example.test"});
  if(!primary)throw Error("Expected the active, approved, verified demo operator. Check the database and operator status.");
  const clinics=await db.collection("clinics").find({name:{$in:["Shapla Care Centre","Bayview Specialist Clinic"]}}).sort({name:1}).toArray();
  const departments=await db.collection("departments").distinct("name");
  if(clinics.length!==2||profiles.some(([,dept])=>!departments.includes(dept)))throw Error("Expected the two original clinics and six departments. Check the demo database.");
  const plan=[{user:primary,fee:800}];
  for(const [index,[name,department,fee,experience]] of profiles.entries()){
    const number=index+1,email="winter-operator-"+number+"@example.test",clinic=clinics[index%2];
    const current=await users.findOne({email});
    if(current && !await users.findOne({...eligible,email,seedGroup:marker}))
      throw Error("Existing or inactive account at "+email+". Stopping without overwriting it.");
    const user=current||{name:"Dr. "+name+" (Demo)",email,role:"operator",status:"active",isDemo:true,seedGroup:marker,verified:true,verificationStatus:"approved",createdAt:new Date(),photoURL:"",
      application:{registrationNumber:"DEMO-WINTER-"+number,qualification:"MBBS · "+department+" (demo)",department,clinic:clinic.name,city:clinic.city,experience,fee,revision:randomUUID(),submittedAt:new Date(),bio:"Fictional "+department+" specialist for testing online and in-person bookings in "+clinic.city+". No real medical services are offered."}};
    plan.push({user,fee:current?.application?.fee??fee});
  }
  console.log(applying?"Applying demo schedule":"Preview only. Run with --apply to save.");
  for(const [index,{user,fee}] of plan.entries()){
    if(!user._id&&applying){
      user.passwordHash=await hashPassword("Operator@1234");
      user._id=(await users.insertOne(user)).insertedId;
      counts.operatorsAdded++;
    }
    let added=0;
    for(const [date,time,mode] of schedule){
      const hour=Number(time.slice(0,2))+(index%4);
      const hh=String(hour).padStart(2,"0");
      const startTime=hh+":00",endTime=hh+":30";
      const startAt=new Date(date+"T"+startTime+":00+06:00"),endAt=new Date(+startAt+1800000);
      if(+startAt<=Date.now()){counts.expired++;continue}
      const overlap=user._id&&await slots.findOne({doctorId:user._id,startAt:{$lt:endAt},endAt:{$gt:startAt}});
      if(overlap){
        if(+overlap.startAt===+startAt&&+overlap.endAt===+endAt&&overlap.mode===mode&&overlap.fee===fee)counts.existing++;
        else {counts.conflicts++;console.log("Skipped overlap:",user.email,date,startTime)}
        continue;
      }
      if(applying){
        try{await saveSlot(String(user._id),{date,startTime,endTime,mode,fee});counts.slotsAdded++}
        catch(e){if(e.status===409){counts.conflicts++;continue}throw e}
      }
      added++;
    }
    console.log(user.email,applying?"slots added":"slots planned",added);
  }
  console.log(counts);
}
try{await main()}catch(e){
  console.error(e.name==="Error"&&!e.status&&!e.code&&!/mongodb|password|secret|uri/i.test(e.message)?e.message:"Check Atlas connectivity, demo access and slot validation. Error code: "+(e.status||e.code||e.name));
  console.error("No existing schedules were replaced. If interrupted, rerun to finish missing entries.");
  process.exitCode=1;
}finally{await closeDatabase()}
