import {ObjectId} from "mongodb";
export const problem=(status,message)=>Object.assign(new Error(message),{status});
export function objectId(value){
 if(typeof value!=="string"||!/^[a-f0-9]{24}$/i.test(value))throw problem(400,"Invalid identifier.");
 return new ObjectId(value);
}
export const handler=fn=>async(req,res)=>{
 res.set("Cache-Control","no-store");
 try{await fn(req,res)}catch(e){if([400,403,404,409,422,502,503].includes(e.status))return res.status(e.status).json({message:e.message});throw e}
};
