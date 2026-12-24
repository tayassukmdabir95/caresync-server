import {doctorView,doctorCursor,publicDoctorFilter,publicDoctorSort} from "./catalog.service.js";
import {getDatabase} from "../../config/db.js";

const invalid=message=>Object.assign(new Error(message),{status:400});
const escapeRegex=value=>value.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const exact=value=>({$regex:"^"+escapeRegex(value)+"$",$options:"i"});
function queryText(value,name){
 if(value===undefined||value==="")return "";
 if(typeof value!=="string"||value.length>100)throw invalid("Invalid "+name);
 return value.trim();
}
function integer(value,name,min,max,fallback){
 if(value===undefined||value==="")return fallback;
 if(typeof value!=="string"||!/^\d+$/.test(value))throw invalid("Invalid "+name);
 const number=Number(value);
 if(!Number.isSafeInteger(number)||number<min||number>max)throw invalid("Invalid "+name);
 return number;
}
const sorts={
 rating:publicDoctorSort,
 "fee-asc":{"application.fee":1,_id:1},
 "fee-desc":{"application.fee":-1,_id:1},
 experience:{"application.experience":-1,_id:1},
 newest:{"application.submittedAt":-1,_id:-1}
};
export function parseSearch(query={}){
 const q=queryText(query.q,"search");
 const department=queryText(query.department,"department"),city=queryText(query.city??query.location,"city");
 const minFee=integer(query.minFee,"minimum fee",0,100000,undefined),maxFee=integer(query.maxFee,"maximum fee",0,100000,undefined);
 const page=integer(query.page,"page",1,10000,1),limit=integer(query.limit,"limit",1,24,12);
 const sort=queryText(query.sort,"sort")||"rating";
 if(!Object.hasOwn(sorts,sort))throw invalid("Invalid sort");
 if(minFee!==undefined&&maxFee!==undefined&&minFee>maxFee)throw invalid("Minimum fee exceeds maximum");
 const filter={...publicDoctorFilter};
 if(q)filter.$or=["name","application.department","application.clinic","application.city","application.qualification","application.bio"].map(key=>({[key]:{$regex:escapeRegex(q),$options:"i"}}));
 if(department)filter["application.department"]=exact(department);
 if(city)filter["application.city"]=exact(city);
 if(minFee!==undefined||maxFee!==undefined)filter["application.fee"]={...(minFee!==undefined&&{$gte:minFee}),...(maxFee!==undefined&&{$lte:maxFee})};
 return {filter,sort:sorts[sort],page,limit};
}
export async function searchDoctors(query){
 const {filter,sort,page,limit}=parseSearch(query);
 const [rows,total]=await Promise.all([
  doctorCursor(filter).sort(sort).skip((page-1)*limit).limit(limit).toArray(),
  getDatabase().collection("users").countDocuments(filter)
 ]);
 return {doctors:rows.map(doctorView),total,page,limit,totalPages:Math.ceil(total/limit)};
}
