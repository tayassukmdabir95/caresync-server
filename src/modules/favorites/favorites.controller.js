import {handler} from "../../lib/domain.js";
import {favorites,favoriteStatus,addFavorite,removeFavorite} from "./favorites.service.js";
export const list=handler(async(req,res)=>res.json({favorites:await favorites(req.user.id)}));
export const status=handler(async(req,res)=>res.json({saved:await favoriteStatus(req.user.id,req.params.id)}));
export const add=handler(async(req,res)=>res.json({saved:await addFavorite(req.user.id,req.params.id)}));
export const remove=handler(async(req,res)=>res.json({saved:await removeFavorite(req.user.id,req.params.id)}));
