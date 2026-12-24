import {handler} from "../../lib/domain.js";
import {startPayment,paymentStatus} from "./payments.service.js";
export const initiate=handler(async(req,res)=>res.json(await startPayment(req.user.id,req.body?.appointmentId)));
export const status=handler(async(req,res)=>res.json({payment:await paymentStatus(req.user.id,req.params.tranId)}));

import {paymentHistory,invoiceData,invoicePdf} from "./history.service.js";
export const history=handler(async(req,res)=>res.json({payments:await paymentHistory(req.user.id)}));
export const invoice=handler(async(req,res)=>res.json({invoice:await invoiceData(req.user.id,req.params.id)}));
export const download=handler(async(req,res)=>{
 const data=await invoiceData(req.user.id,req.params.id);res.set("Content-Type","application/pdf").set("Content-Disposition",'attachment; filename="caresync-receipt-'+data.id+'.pdf"').send(invoicePdf(data));
});
