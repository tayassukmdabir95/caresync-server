import { profileFields, readProfile } from "./users.service.js";
import { decodeFile } from "../../lib/uploads.js";

export async function profile(req,res) {
  const user = await readProfile(req.user.id);
  if(!user) return res.status(404).json({message:"Account unavailable"});
  res.json({user});
}
export async function updateProfile(req,res) {
  const fields = profileFields(req.body);
  if(!fields) return res.status(400).json({message:"Check your name, phone, bio and HTTPS image URL."});
  const user = await readProfile(req.user.id, fields);
  if(!user) return res.status(404).json({message:"Account unavailable"});
  res.json({user});
}
export async function avatar(req,res) {
  const image = decodeFile(req.body?.image, ["image/png","image/jpeg"]);
  if(!image) return res.status(400).json({message:"Choose a JPEG or PNG up to 512 KB."});
  const key = process.env.IMGBB_API_KEY;
  if(!key) return res.status(503).json({message:"Avatar uploads need an ImgBB API key."});
  try {
    const form = new FormData();
    form.append("key",key);
    form.append("image",new Blob([image.bytes],{type:image.type}),image.type === "image/png" ? "avatar.png" : "avatar.jpg");
    const reply = await fetch("https://api.imgbb.com/1/upload",{method:"POST",body:form,signal:AbortSignal.timeout(20000)});
    const data = await reply.json();
    const url = data.data?.url;
    if(!reply.ok || !data.success || typeof url !== "string" || !URL.canParse(url) || new URL(url).protocol !== "https:") throw new Error();
    res.json({url});
  } catch {
    res.status(502).json({message:"Image host unavailable. Try again."});
  }
}
