
import { Router } from "express";

import {
  createVehicleController,
  getVehiclesController,
  getVehicleByIdController,
  updateVehicleController,
} from "../controllers/vehicle.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  createVehicleController
);

router.get(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  getVehiclesController
);

router.get(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  getVehicleByIdController
);

router.patch(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  updateVehicleController
);

export default router;
