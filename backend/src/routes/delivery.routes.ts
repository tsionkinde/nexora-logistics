import { Router } from "express";
import {
  createDeliveryController,
  getDeliveriesController,
  getDeliveryByIdController,
  updateDeliveryStatusController,
} from "../controllers/delivery.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

// CREATE DELIVERY
router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  createDeliveryController
);
// GET ALL DELIVERIES
router.get(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF", "CUSTOMER"),
  getDeliveriesController
);
// GET DELIVERY BY ID
router.get(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "STAFF", "CUSTOMER"),
  getDeliveryByIdController
);
// UPDATE DELIVERY STATUS
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  updateDeliveryStatusController
);

export default router;