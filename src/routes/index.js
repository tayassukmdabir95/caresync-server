import { getDatabase } from "../config/db.js";
import { Router } from "express";
import { allowRoles, requireAuth } from "../middleware/auth.js";
import authRoutes from "../modules/auth/auth.routes.js";
import usersRoutes from "../modules/users/users.routes.js";
import doctorsRoutes from "../modules/doctors/doctors.routes.js";
import departmentsRoutes from "../modules/departments/departments.routes.js";
import clinicsRoutes from "../modules/clinics/clinics.routes.js";
import slotsRoutes from "../modules/slots/slots.routes.js";
import appointmentsRoutes from "../modules/appointments/appointments.routes.js";
import paymentCallbacks from "../modules/payments/callback.routes.js";
import paymentsRoutes from "../modules/payments/payments.routes.js";
import consultationsRoutes from "../modules/consultations/consultations.routes.js";
import analyticsRoutes from "../modules/analytics/analytics.routes.js";
import adminRoutes from "../modules/admin/admin.routes.js";
import assistantRoutes from "../modules/assistant/assistant.routes.js";
import favoritesRoutes from "../modules/favorites/favorites.routes.js";
import reviewsRoutes from "../modules/reviews/reviews.routes.js";
import supportRoutes from "../modules/support/support.routes.js";

const router = Router();
router.get("/health", (req, res) => {
  res.json({ ok: true, service: "caresync-api" });
});

router.get("/health/db", async (req, res) => {
  await getDatabase().command({ ping: 1 });
  res.json({ ok: true, database: "connected" });
});

router.use("/auth", authRoutes);
router.use("/users", requireAuth, usersRoutes);
router.use("/doctors", doctorsRoutes);
router.use("/departments", departmentsRoutes);
router.use("/clinics", clinicsRoutes);
router.use("/slots", requireAuth, allowRoles("operator"), slotsRoutes);
router.use("/appointments", requireAuth, appointmentsRoutes);
router.use("/payments/callback", paymentCallbacks);
router.use("/payments", requireAuth, allowRoles("patient"), paymentsRoutes);
router.use("/consultations", requireAuth, allowRoles("patient", "operator"), consultationsRoutes);
router.use("/analytics", requireAuth, allowRoles("operator"), analyticsRoutes);
router.use("/admin", requireAuth, allowRoles("admin"), adminRoutes);
router.use("/assistant", requireAuth, allowRoles("patient"), assistantRoutes);
router.use("/favorites", requireAuth, allowRoles("patient"), favoritesRoutes);
router.use("/reviews", requireAuth, allowRoles("patient"), reviewsRoutes);
router.use("/support", supportRoutes);
export default router;
