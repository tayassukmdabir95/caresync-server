import {Router} from "express";
import {list,create,edit,remove} from "./slots.controller.js";
const router=Router();
router.get("/",list);
router.post("/",create);
router.patch("/:id",edit);
router.delete("/:id",remove);
export default router;
