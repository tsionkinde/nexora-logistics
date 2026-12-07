
import type { Request, Response } from "express";

import {
  createShipment,
  getShipments,
  getShipmentById,
  updateShipmentStatus,
  trackShipmentByNumber,
} from "../services/shipment.service.js";

// ==================================
// CREATE SHIPMENT
// ==================================

export const createShipmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      orderId,
      packageDescription,
      weightKg,
    } = req.body;

    // Validate required order ID
    if (
      typeof orderId !== "string" ||
      orderId.trim().length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid order ID is required",
      });
    }

    // Validate optional package description
    if (
      packageDescription !== undefined &&
      packageDescription !== null &&
      typeof packageDescription !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Package description must be a string",
      });
    }

    // Validate optional weight
    if (
      weightKg !== undefined &&
      weightKg !== null &&
      (
        typeof weightKg !== "number" ||
        !Number.isFinite(weightKg) ||
        weightKg <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Weight must be a positive number",
      });
    }

    const createdById = req.user!.id;

    const shipment = await createShipment(
      {
        orderId: orderId.trim(),
        packageDescription,
        weightKg,
      },
      createdById
    );

    return res.status(201).json({
      success: true,
      message: "Shipment created successfully",
      data: shipment,
    });

  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ORDER_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "The specified order does not exist",
        });
      }

      if (error.message === "ORDER_NOT_READY_FOR_SHIPMENT") {
        return res.status(400).json({
          success: false,
          message: "This order is not eligible for shipment creation",
        });
      }
    }

    console.error("Create shipment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create shipment",
    });
  }
};

// ==================================
// GET ALL SHIPMENTS
// ==================================

export const getShipmentsController = async (
  req: Request,
  res: Response
) => {
  try {
    const user = req.user!;

    const shipments =
      user.role === "CUSTOMER"
        ? await getShipments(user.id)
        : await getShipments();

    return res.status(200).json({
      success: true,
      message: "Shipments retrieved successfully",
      count: shipments.length,
      data: shipments,
    });
    

  } catch (error) {
    console.error("Get shipments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipments",
    });
    
  }
  
};
// GET SHIPMENT BY ID
export const getShipmentByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const user = req.user!;

    // Get shipment ID from the URL
    const rawId = req.params.id;
    const shipmentId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!shipmentId) {
      return res.status(400).json({
        success: false,
        message: "Shipment ID is required",
      });
    }

    // Customers can only access their own shipments
    const shipment =
      user.role === "CUSTOMER"
        ? await getShipmentById(shipmentId, user.id)
        : await getShipmentById(shipmentId);

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shipment retrieved successfully",
      data: shipment,
    });
  } catch (error) {
    console.error("Get shipment by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipment",
    });
  }
};
// UPDATE SHIPMENT STATUS
export const updateShipmentStatusController = async (
  req: Request,
  res: Response
) => {
  try {
    const rawId = req.params.id;
    const shipmentId = Array.isArray(rawId) ? rawId[0] : rawId;

    const { newStatus, description, location } = req.body;

    if (!shipmentId) {
      return res.status(400).json({
        success: false,
        message: "Shipment ID is required",
      });
    }

    const validStatuses = [
      "CREATED",
      "PICKED_UP",
      "IN_TRANSIT",
      "ARRIVED_AT_DESTINATION",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "DELIVERY_FAILED",
      "RETURNED",
      "CANCELLED",
    ];

    if (
      typeof newStatus !== "string" ||
      !validStatuses.includes(newStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment status",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a string",
      });
    }

    if (
      location !== undefined &&
      location !== null &&
      typeof location !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Location must be a string",
      });
    }

    const updatedShipment = await updateShipmentStatus({
      shipmentId,
      newStatus: newStatus as
        | "CREATED"
        | "PICKED_UP"
        | "IN_TRANSIT"
        | "ARRIVED_AT_DESTINATION"
        | "OUT_FOR_DELIVERY"
        | "DELIVERED"
        | "DELIVERY_FAILED"
        | "RETURNED"
        | "CANCELLED",
      createdById: req.user!.id,
      description,
      location,
    });

    return res.status(200).json({
      success: true,
      message: "Shipment status updated successfully",
      data: updatedShipment,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "SHIPMENT_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Shipment not found",
        });
      }

      if (error.message === "INVALID_STATUS_TRANSITION") {
        return res.status(400).json({
          success: false,
          message: "This shipment status transition is not allowed",
        });
      }

      if (error.message === "NEW_DELIVERY_ATTEMPT_REQUIRED") {
        return res.status(400).json({
          success: false,
          message: "A new delivery attempt is required before retrying delivery",
        });
      }
    }

    console.error("Update shipment status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update shipment status",
    });
  }
};
// PUBLIC TRACK SHIPMENT
export const trackShipmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const rawTrackingNumber = req.params.trackingNumber;

    const trackingNumber = Array.isArray(rawTrackingNumber)
      ? rawTrackingNumber[0]
      : rawTrackingNumber;

    if (!trackingNumber || trackingNumber.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Tracking number is required",
      });
    }

    const shipment = await trackShipmentByNumber(trackingNumber);

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found. Please check your tracking number.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shipment tracking information retrieved successfully",
      data: shipment,
    });
  } catch (error) {
    console.error("Public tracking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tracking information",
    });
  }
};
