
import type { Request, Response } from "express";

import {
  createAssignment,
  getAssignments,
  getAssignmentById,
  updateAssignmentStatus,
} from "../services/assignment.service.js";

// 1. Create an assignment
export const createAssignmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const { deliveryId, driverId, vehicleId } = req.body;

    if (
      typeof deliveryId !== "string" ||
      !deliveryId.trim() ||
      typeof driverId !== "string" ||
      !driverId.trim() ||
      typeof vehicleId !== "string" ||
      !vehicleId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Delivery ID, driver ID, and vehicle ID are required",
      });
    }

    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const assignment = await createAssignment({
      deliveryId,
      driverId,
      vehicleId,
      assignedById: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Driver and vehicle assigned successfully",
      data: assignment,
    });
  } catch (error) {
    if (error instanceof Error) {
      const errors: Record<string, { status: number; message: string }> = {
        DELIVERY_NOT_FOUND: {
          status: 404,
          message: "Delivery not found",
        },
        DELIVERY_NOT_SCHEDULED: {
          status: 400,
          message: "Only scheduled deliveries can be assigned",
        },
        DELIVERY_ALREADY_ASSIGNED: {
          status: 409,
          message: "This delivery already has an active assignment",
        },
        DRIVER_NOT_FOUND: {
          status: 404,
          message: "Driver not found",
        },
        DRIVER_NOT_AVAILABLE: {
          status: 409,
          message: "Driver is not available or their account is inactive",
        },
        VEHICLE_NOT_FOUND: {
          status: 404,
          message: "Vehicle not found",
        },
        VEHICLE_NOT_AVAILABLE: {
          status: 409,
          message: "Vehicle is not available",
        },
        VEHICLE_CAPACITY_INSUFFICIENT: {
          status: 400,
          message: "Vehicle capacity is insufficient for this shipment",
        },
        DRIVER_SCHEDULE_CONFLICT: {
          status: 409,
          message: "Driver has another assignment during this period",
        },
        VEHICLE_SCHEDULE_CONFLICT: {
          status: 409,
          message: "Vehicle has another assignment during this period",
        },
      };

      const knownError = errors[error.message];

      if (knownError) {
        return res.status(knownError.status).json({
          success: false,
          message: knownError.message,
        });
      }
    }

    console.error("Create assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create assignment",
    });
  }
};

// 2. Get all assignments
export const getAssignmentsController = async (
  _req: Request,
  res: Response
) => {
  try {
    const assignments = await getAssignments();

    return res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments,
    });
  } catch (error) {
    console.error("Get assignments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve assignments",
    });
  }
};

// 3. Get one assignment
export const getAssignmentByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const assignmentId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Assignment ID is required",
      });
    }

    const assignment = await getAssignmentById(assignmentId);

    return res.status(200).json({
      success: true,
      data: assignment,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "ASSIGNMENT_NOT_FOUND"
    ) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    console.error("Get assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve assignment",
    });
  }
};

// 4. Complete or cancel an assignment
export const updateAssignmentStatusController = async (
  req: Request,
  res: Response
) => {
  try {
    const assignmentId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    const { status } = req.body;

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Assignment ID is required",
      });
    }

    if (status !== "COMPLETED" && status !== "CANCELLED") {
      return res.status(400).json({
        success: false,
        message: "Status must be COMPLETED or CANCELLED",
      });
    }

    const assignment = await updateAssignmentStatus(
      assignmentId,
      status
    );

    return res.status(200).json({
      success: true,
      message: `Assignment ${status.toLowerCase()} successfully`,
      data: assignment,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ASSIGNMENT_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Assignment not found",
        });
      }

      if (error.message === "ASSIGNMENT_NOT_ACTIVE") {
        return res.status(400).json({
          success: false,
          message: "Only active assignments can be updated",
        });
      }
    }

    console.error("Update assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update assignment",
    });
  }
};
