import {handler} from "../../lib/domain.js";
import {operatorAnalytics,globalAnalytics,auditPayments,auditAppointments} from "./analytics.service.js";
export const operator=handler(async(req,res)=>res.json(await operatorAnalytics(req.user.id)));
export const global=handler(async(req,res)=>res.json(await globalAnalytics()));
export const payments=handler(async(req,res)=>res.json(await auditPayments(req.query)));
export const appointments=handler(async(req,res)=>res.json(await auditAppointments(req.query)));
