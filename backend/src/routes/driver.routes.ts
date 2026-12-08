
import { Router } from "express";

import {
  createDriverController,
  getDriversController,
  getDriverByIdController,
  updateDriverController,
} from "../controllers/driver.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

// Only ADMIN and STAFF can manage drivers
router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  createDriverController
);

router.get(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  getDriversController
);

router.get(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  getDriverByIdController
);

router.patch(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  updateDriverController
);

export default router;
