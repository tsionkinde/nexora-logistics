
import { Router } from "express";

import {
  createOrderController,
  getOrdersController,
  getOrderByIdController,
  updateOrderStatusController,
} from "../controllers/order.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

// Initialize router
const router = Router();

// Create order
router.post(
  "/",
  authenticate,
  authorizeRoles("CUSTOMER"),
  createOrderController
);

// Get all orders
router.get(
  "/",
  authenticate,
  authorizeRoles("CUSTOMER", "ADMIN", "STAFF"),
  getOrdersController
);

// Get order by ID
router.get(
  "/:id",
  authenticate,
  authorizeRoles("CUSTOMER", "ADMIN", "STAFF"),
  getOrderByIdController
);

// Update order status
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  updateOrderStatusController
);

export default router;
