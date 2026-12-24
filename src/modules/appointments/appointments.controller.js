import {handler} from "../../lib/domain.js";
import {reserve,ownAppointments,ownAppointment,cancelAppointment} from "./appointments.service.js";
export const create=handler(async(req,res)=>res.status(201).json({appointment:await reserve(req.user,req.body)}));
export const list=handler(async(req,res)=>res.json({appointments:await ownAppointments(req.user.id)}));
export const detail=handler(async(req,res)=>res.json({appointment:await ownAppointment(req.user.id,req.params.id)}));
export const cancel=handler(async(req,res)=>res.json({appointment:await cancelAppointment(req.user.id,req.params.id)}));
