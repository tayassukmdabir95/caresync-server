import {connectDatabase, getDatabase, closeDatabase} from "../src/config/db.js";
import {env} from "../src/config/env.js";
import {publicSlots, saveSlot} from "../src/modules/slots/slots.service.js";

const apply = process.argv[2] === "--apply";
const targets = [{email:"operator@example.test"}];
for (let i=1;i<=6;i++) {
  targets.push({email:"directory-sample-"+i+"@example.test","application.registrationNumber":"DEMO-DIRECTORY-"+i});
  targets.push({email:"winter-operator-"+i+"@example.test",seedGroup:"caresync-demo-winter-2026-v1"});
}
const day = 86400000;
const today = Date.now()+6*3600000;
const modes = ["online","in-person"];
const dates = [1,3,6,9,13,18,23,29,33,36,39,42,45,48,51,54];

async function run(){
  if(!env.mongoUri || env.dbName!=="caresync" || process.env.NODE_ENV==="production" ||
     process.argv.length > (apply?3:2)) throw Error("Run locally on the caresync demo database with no arguments or --apply.");
  await connectDatabase();
  const db=getDatabase(), slots=db.collection("slots");
  let total=0,ready=0;
  console.log(apply?"Adding missing availability":"Preview only. Use --apply to add slots.");
  for (const [index,target] of targets.entries()){
    const user=await db.collection("users").findOne({...target,role:"operator",isDemo:true,status:"active",verified:true,verificationStatus:"approved"});
    const fee=user?.application?.fee ?? (index===0?800:null);
    if(!user || !Number.isSafeInteger(fee) || fee<10 || fee>100000){
      console.log("Skipped: check approval, demo identity or fee",target.email);
      continue;
    }
    const id=String(user._id);
    const available=await publicSlots(id);
    const count=rows=>modes.map(mode=>rows.filter(s=>s.mode===mode).length);
    const before=count(available), needed=before.map(n=>Math.max(0,4-n));
    let added=0;
    for(const [j,offset] of dates.entries()){
      const k=j%2;
      if(!needed[k]) continue;
      const date=new Date(today+offset*day).toISOString().slice(0,10);
      const hour=String(9+(index+j)%8).padStart(2,"0");
      const startTime=hour+":00",endTime=hour+":30";
      const startAt=new Date(date+"T"+startTime+":00+06:00"),endAt=new Date(+startAt+1800000);
      if(await slots.findOne({doctorId:user._id,startAt:{$lt:endAt},endAt:{$gt:startAt}}))continue;
      if(apply){
        try{await saveSlot(id,{date,startTime,endTime,mode:modes[k],fee})}
        catch(e){if(e.status===409)continue;throw e}
      }
      needed[k]--;
      added++;
    }
    total+=added;
    const after=apply?count(await publicSlots(id)):before;
    if(after.every(n=>n>=4))ready++;
    console.log(user.name,apply?"added":"planned",added,"| live online / in-person:",after.join(" / "));
  }
  console.log(apply?"Added":"Planned",total,"slots | Ready now:",ready+"/13");
  if(apply && ready<13){console.log("Some profiles still need review. Check the counts above.");process.exitCode=1}
}
try{await run()}catch(e){
  console.error("Check the local demo environment, Atlas connection and slot validation. Code:",e.status||e.code||e.name);
  process.exitCode=1;
}finally{await closeDatabase()}
