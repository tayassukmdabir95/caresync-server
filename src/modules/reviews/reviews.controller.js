import {handler} from "../../lib/domain.js";
import {ownReview,submitReview,publicReviews} from "./reviews.service.js";
export const own=handler(async(req,res)=>res.json(await ownReview(req.user.id,req.params.id)));
export const submit=handler(async(req,res)=>res.status(201).json({review:await submitReview(req.user.id,req.params.id,req.body)}));
export const publicList=handler(async(req,res)=>res.json({reviews:await publicReviews(req.params.id)}));
