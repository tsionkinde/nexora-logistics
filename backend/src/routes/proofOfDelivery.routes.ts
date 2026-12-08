
import { Router } from "express";

import {
  createProofOfDeliveryController,
  getProofOfDeliveryController,
} from "../controllers/proofOfDelivery.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

// ADMIN, STAFF, or DRIVER can submit proof.
// Drivers are checked against the delivery's active assignment.
router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF", "DRIVER"),
  createProofOfDeliveryController
);

// Only ADMIN and STAFF can retrieve proof records.
router.get(
  "/:deliveryId",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  getProofOfDeliveryController
);

export default router;
