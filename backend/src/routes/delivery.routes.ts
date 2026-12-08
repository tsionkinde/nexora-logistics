import { Router } from "express";
import {
  createDeliveryController,
  getDeliveriesController,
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

export default router;