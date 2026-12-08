import type { Request, Response } from "express";
import {
  createDelivery,
  getDeliveries,
} from "../services/delivery.service.js";

// CREATE DELIVERY
export const createDeliveryController = async (
  req: Request,
  res: Response
) => {
  try {
    const { shipmentId, scheduledStart, scheduledEnd } = req.body;

    // Validate shipment ID
    if (
      typeof shipmentId !== "string" ||
      shipmentId.trim().length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid shipment ID is required",
      });
    }

    // Validate date inputs
    if (
      typeof scheduledStart !== "string" ||
      typeof scheduledEnd !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Scheduled start and end dates are required",
      });
    }

    const startDate = new Date(scheduledStart);
    const endDate = new Date(scheduledEnd);

    if (
      !Number.isFinite(startDate.getTime()) ||
      !Number.isFinite(endDate.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format",
      });
    }

    if (endDate <= startDate) {
      return res.status(400).json({
        success: false,
        message: "Scheduled end must be later than scheduled start",
      });
    }

    // Create delivery attempt
    const delivery = await createDelivery({
      shipmentId: shipmentId.trim(),
      scheduledStart: startDate,
      scheduledEnd: endDate,
    });

    return res.status(201).json({
      success: true,
      message: "Delivery scheduled successfully",
      data: delivery,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "SHIPMENT_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Shipment not found",
        });
      }

      if (error.message === "SHIPMENT_NOT_READY_FOR_DELIVERY") {
        return res.status(400).json({
          success: false,
          message: "Shipment is not ready for delivery",
        });
      }

      if (error.message === "ACTIVE_DELIVERY_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "An active delivery attempt already exists",
        });
      }

      if (error.message === "PREVIOUS_ATTEMPT_NOT_FAILED") {
        return res.status(400).json({
          success: false,
          message: "The previous delivery attempt must be failed before retrying",
        });
      }
    }

    console.error("Create delivery error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to schedule delivery",
    });
  }
};
// GET ALL DELIVERIES
export const getDeliveriesController = async (
  req: Request,
  res: Response
) => {
  try {
    const user = req.user!;

    const deliveries =
      user.role === "CUSTOMER"
        ? await getDeliveries(user.id)
        : await getDeliveries();

    return res.status(200).json({
      success: true,
      message: "Deliveries retrieved successfully",
      count: deliveries.length,
      data: deliveries,
    });
  } catch (error) {
    console.error("Get deliveries error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve deliveries",
    });
  }
};