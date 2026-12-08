
import type { Request, Response } from "express";

import {
  createDriver,
  getDrivers,
  getDriverById,
  updateDriver,
} from "../services/driver.service.js";

// Allowed driver statuses
const DRIVER_STATUSES = ["AVAILABLE", "ON_DELIVERY", "INACTIVE"];

// 1. Register a new driver
export const createDriverController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      fullName,
      email,
      password,
      phone,
      licenseNumber,
    } = req.body;

    // Validate required fields
    if (
      !fullName?.trim() ||
      !email?.trim() ||
      !password ||
      !licenseNumber?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, password, and license number are required",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof licenseNumber !== "string" ||
      (phone !== undefined && typeof phone !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid input data",
      });
    }

    const driver = await createDriver({
      fullName,
      email,
      password,
      phone,
      licenseNumber,
    });

    return res.status(201).json({
      success: true,
      message: "Driver registered successfully",
      data: driver,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "DRIVER_EMAIL_ALREADY_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "A user with this email already exists",
        });
      }

      if (error.message === "DRIVER_LICENSE_ALREADY_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "A driver with this license number already exists",
        });
      }
    }

    console.error("Create driver error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to register driver",
    });
  }
};

// 2. Get all drivers
export const getDriversController = async (
  _req: Request,
  res: Response
) => {
  try {
    const drivers = await getDrivers();

    return res.status(200).json({
      success: true,
      count: drivers.length,
      data: drivers,
    });
  } catch (error) {
    console.error("Get drivers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve drivers",
    });
  }
};

// 3. Get one driver by ID
export const getDriverByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const driverId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!driverId) {
      return res.status(400).json({
        success: false,
        message: "Driver ID is required",
      });
    }

    const driver = await getDriverById(driverId);

    return res.status(200).json({
      success: true,
      data: driver,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "DRIVER_NOT_FOUND"
    ) {
      return res.status(404).json({
        success: false,
        message: "Driver not found",
      });
    }

    console.error("Get driver error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve driver",
    });
  }
};

// 4. Update driver information
export const updateDriverController = async (
  req: Request,
  res: Response
) => {
  try {
    const driverId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!driverId) {
      return res.status(400).json({
        success: false,
        message: "Driver ID is required",
      });
    }

    const {
      fullName,
      email,
      phone,
      licenseNumber,
      status,
    } = req.body;

    // Validate status
    if (
      status !== undefined &&
      !DRIVER_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid driver status",
      });
    }

    // Validate field types
    if (
      (fullName !== undefined && typeof fullName !== "string") ||
      (email !== undefined && typeof email !== "string") ||
      (phone !== undefined && typeof phone !== "string") ||
      (licenseNumber !== undefined &&
        typeof licenseNumber !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid input data",
      });
    }

    if (
      fullName !== undefined && !fullName.trim() ||
      email !== undefined && !email.trim() ||
      licenseNumber !== undefined && !licenseNumber.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Fields cannot contain only spaces",
      });
    }

    if (
      fullName === undefined &&
      email === undefined &&
      phone === undefined &&
      licenseNumber === undefined &&
      status === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update",
      });
    }

    const updatedDriver = await updateDriver(driverId, {
      fullName,
      email,
      phone,
      licenseNumber,
      status,
    });

    return res.status(200).json({
      success: true,
      message: "Driver updated successfully",
      data: updatedDriver,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "DRIVER_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Driver not found",
        });
      }

      if (error.message === "DRIVER_EMAIL_ALREADY_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "A user with this email already exists",
        });
      }

      if (error.message === "DRIVER_LICENSE_ALREADY_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "A driver with this license number already exists",
        });
      }
    }

    console.error("Update driver error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update driver",
    });
  }
};
