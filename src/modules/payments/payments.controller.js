import {handler} from "../../lib/domain.js";
import {startPayment,paymentStatus} from "./payments.service.js";
export const initiate=handler(async(req,res)=>res.json(await startPayment(req.user.id,req.body?.appointmentId)));
export const status=handler(async(req,res)=>res.json({payment:await paymentStatus(req.user.id,req.params.tranId)}));
