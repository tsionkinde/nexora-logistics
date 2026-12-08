
import type { Request, Response } from "express";

import {
  createVehicle,
  getVehicles,
  getVehicleById,
  updateVehicle,
} from "../services/vehicle.service.js";

const VEHICLE_STATUSES = [
  "AVAILABLE",
  "IN_USE",
  "MAINTENANCE",
  "INACTIVE",
];

// 1. Register a vehicle
export const createVehicleController = async (
  req: Request,
  res: Response
) => {
  try {
    const { plateNumber, model, capacityKg } = req.body;

    if (
      typeof plateNumber !== "string" ||
      !plateNumber.trim() ||
      typeof model !== "string" ||
      !model.trim() ||
      capacityKg === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Plate number, model, and capacity are required",
      });
    }

    const capacity = Number(capacityKg);

    if (!Number.isFinite(capacity) || capacity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Vehicle capacity must be a positive number",
      });
    }

    const vehicle = await createVehicle({
      plateNumber,
      model,
      capacityKg: capacity,
    });

    return res.status(201).json({
      success: true,
      message: "Vehicle registered successfully",
      data: vehicle,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "VEHICLE_PLATE_ALREADY_EXISTS"
    ) {
      return res.status(409).json({
        success: false,
        message: "A vehicle with this plate number already exists",
      });
    }

    console.error("Create vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to register vehicle",
    });
  }
};

// 2. Get all vehicles
export const getVehiclesController = async (
  _req: Request,
  res: Response
) => {
  try {
    const vehicles = await getVehicles();

    return res.status(200).json({
      success: true,
      count: vehicles.length,
      data: vehicles,
    });
  } catch (error) {
    console.error("Get vehicles error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve vehicles",
    });
  }
};

// 3. Get vehicle by ID
export const getVehicleByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const vehicleId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!vehicleId) {
      return res.status(400).json({
        success: false,
        message: "Vehicle ID is required",
      });
    }

    const vehicle = await getVehicleById(vehicleId);

    return res.status(200).json({
      success: true,
      data: vehicle,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "VEHICLE_NOT_FOUND"
    ) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    console.error("Get vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve vehicle",
    });
  }
};

// 4. Update vehicle
export const updateVehicleController = async (
  req: Request,
  res: Response
) => {
  try {
    const vehicleId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!vehicleId) {
      return res.status(400).json({
        success: false,
        message: "Vehicle ID is required",
      });
    }

    const { plateNumber, model, capacityKg, status } = req.body;

    if (
      (plateNumber !== undefined && typeof plateNumber !== "string") ||
      (model !== undefined && typeof model !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle information",
      });
    }

    if (
      (plateNumber !== undefined && !plateNumber.trim()) ||
      (model !== undefined && !model.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Plate number and model cannot be empty",
      });
    }

    if (capacityKg !== undefined) {
      const capacity = Number(capacityKg);

      if (!Number.isFinite(capacity) || capacity <= 0) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be a positive number",
        });
      }
    }

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !VEHICLE_STATUSES.includes(status))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle status",
      });
    }

    if (
      plateNumber === undefined &&
      model === undefined &&
      capacityKg === undefined &&
      status === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update",
      });
    }

    const vehicle = await updateVehicle(vehicleId, {
      plateNumber,
      model,
      capacityKg:
        capacityKg === undefined ? undefined : Number(capacityKg),
      status,
    });

    return res.status(200).json({
      success: true,
      message: "Vehicle updated successfully",
      data: vehicle,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "VEHICLE_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Vehicle not found",
        });
      }

      if (error.message === "VEHICLE_PLATE_ALREADY_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "This plate number is already registered",
        });
      }

      if (error.message === "VEHICLE_HAS_ACTIVE_ASSIGNMENT") {
        return res.status(409).json({
          success: false,
          message: "Cannot make this vehicle available while it has an active assignment",
        });
      }
    }

    console.error("Update vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update vehicle",
    });
  }
};
