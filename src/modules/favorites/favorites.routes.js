import {Router} from "express";
import {list,status,add,remove} from "./favorites.controller.js";
const router=Router();
router.get("/",list);
router.get("/:id",status);
router.put("/:id",add);
router.delete("/:id",remove);
export default router;
