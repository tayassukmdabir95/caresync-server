import {Router} from "express";
import {catalogList,catalogOne} from "../catalog/catalog.controller.js";
const router=Router();
router.get("/",catalogList("clinics"));
router.get("/:slug",catalogOne("clinics"));
export default router;
