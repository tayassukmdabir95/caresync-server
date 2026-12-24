import {Router} from "express";
import {listDoctors,listUsers,credential,review,badge,manage,pending} from "./admin.controller.js";
import {catalogAdmin} from "../catalog/catalog.controller.js";
import {list as tickets,review as reviewTicket} from "../support/support.controller.js";
import {global,payments,appointments} from "../analytics/analytics.controller.js";
const router=Router();
router.get("/analytics",global);
router.get("/transactions",payments);
router.get("/appointments",appointments);
router.get("/tickets",tickets);
router.patch("/tickets/:id",reviewTicket);
router.get("/doctors",listDoctors);
router.get("/doctors/:id/credential",credential);
router.patch("/doctors/:id/review",review);
router.patch("/doctors/:id/badge",badge);
router.get("/users",listUsers);
router.patch("/users/:id",manage);
for(const kind of ["departments","clinics"]){
 router.get("/"+kind,catalogAdmin(kind));
 router.post("/"+kind,catalogAdmin(kind));
 router.patch("/"+kind+"/:slug",catalogAdmin(kind));
}
router.use(pending);
export default router;
