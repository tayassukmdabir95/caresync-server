import {handler} from "../../lib/domain.js";
import {recommend} from "./assistant.service.js";
export const chat=handler(async(req,res)=>res.json(await recommend(req.body)));
