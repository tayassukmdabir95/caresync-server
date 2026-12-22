import test from "node:test";
import assert from "node:assert/strict";
import { profileFields } from "../src/modules/users/users.service.js";
import { decodeFile } from "../src/lib/uploads.js";

test("profile update whitelists four fields",()=>{
  const data=profileFields({name:" Demo ",bio:"Test",phone:"+88012345",photoURL:"",role:"admin",status:"active"});
  assert.deepEqual(data,{name:"Demo",bio:"Test",phone:"+88012345",photoURL:""});
  assert.equal(profileFields({...data,photoURL:"javascript:alert(1)"}),null);
});
test("uploads reject unsupported content and invalid base64",()=>{
  assert.equal(decodeFile("invalid!",["image/png"]),null);
  const pdf=Buffer.from("%PDF-1.4 test").toString("base64");
  assert.equal(decodeFile(pdf,["image/png"]),null);
  assert.equal(decodeFile(pdf,["application/pdf"]).type,"application/pdf");
});
