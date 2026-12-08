
import { Router } from "express";

import {
  createAssignmentController,
  getAssignmentsController,
  getAssignmentByIdController,
  updateAssignmentStatusController,
} from "../controllers/assignment.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  createAssignmentController
);

router.get(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  getAssignmentsController
);

router.get(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  getAssignmentByIdController
);

router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("ADMIN", "STAFF"),
  updateAssignmentStatusController
);

export default router;
