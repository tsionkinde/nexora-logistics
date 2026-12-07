
import { Router } from "express";

// import { createShipmentController } from "../controllers/shipment.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import {
  createShipmentController,
  getShipmentsController,
  getShipmentByIdController,
} from "../controllers/shipment.controller.js";
const router = Router();

// Create shipment
router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  createShipmentController
  
);
// Get all shipments
router.get(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF", "CUSTOMER"),
  getShipmentsController
);
router.get(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "STAFF", "CUSTOMER"),
  getShipmentByIdController
);

export default router;
