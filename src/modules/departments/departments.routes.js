import {Router} from "express";
import {catalogList,catalogOne} from "../catalog/catalog.controller.js";
const router=Router();
router.get("/",catalogList("departments"));
router.get("/:slug",catalogOne("departments"));
export default router;
