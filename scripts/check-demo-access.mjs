import { env } from "../src/config/env.js";
import { connectDatabase,closeDatabase,getDatabase,transaction } from "../src/config/db.js";
import { hashPassword,verifyPassword } from "../src/lib/password.js";

// These are public assignment logins. Never use them in a real application.
const accounts = [
  ["admin","admin@caresync.com","Admin@1234"],
  ["operator","operator@example.test","Operator@1234"],
  ["patient","patient@example.test","Patient@1234"],
];
const apply = process.argv[2] === "--set-demo-passwords";
async function main(){
  if(!env.mongoUri || env.dbName !== "caresync" || process.env.NODE_ENV==="production" || (process.argv[2] && !apply))
    throw Error("Use a local shell, DB_NAME=caresync and a dedicated fictional demo database.");
  await connectDatabase();
  const db=getDatabase();
  const pending=[];
  for(const [role,email,password] of accounts){
    const user=await db.collection("users").findOne({email,role,status:"active",isDemo:true});
    if(!user) throw Error("Missing, inactive or non-demo account: "+email+". No passwords changed.");
    const ok=await verifyPassword(password,user.passwordHash);
    console.log(email,ok?"matches README":"password differs");
    if(role==="operator" && !(user.verified && user.verificationStatus==="approved" && user.application?.revision))
      console.warn("Operator needs application approval and verification before scheduling.");
    if(!ok)pending.push({user,password});
  }
  if(!pending.length)return console.log("All three demo password hashes match. Test sign-in on the live site.");
  if(!apply){process.exitCode=1;return console.log("Checked only. No passwords changed.");}
  const changes=await Promise.all(pending.map(async({user,password})=>({user,hash:await hashPassword(password)})));
  await transaction(async(database,session)=>{
    for(const {user,hash} of changes){
      const {_id,email,role,passwordHash}=user;
      const result=await database.collection("users").updateOne({_id,email,role,passwordHash,status:"active",isDemo:true},{$set:{passwordHash:hash}},{session});
      if(result.matchedCount!==1)throw Error("Demo account changed. Transaction cancelled.");
      await database.collection("sessions").deleteMany({userId:_id},{session});
    }
  });
  console.log("Updated "+changes.length+" demo account(s) and cleared their old sessions. Run the check again.");
}
try{await main()}catch(e){console.error(e.message?.startsWith("Missing,")||e.message?.startsWith("Use a local")?e.message:"Check the demo database, account state and replica set. Re-run without flags to verify.");process.exitCode=1}finally{await closeDatabase()}
