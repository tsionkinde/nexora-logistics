
import type { Request, Response } from "express";

import {
  createProofOfDelivery,
  getProofOfDelivery,
} from "../services/proofOfDelivery.service.js";

// 1. Submit proof of delivery
export const createProofOfDeliveryController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      deliveryId,
      recipientName,
      confirmation,
      photoUrl,
      signatureUrl,
      notes,
    } = req.body;

    if (
      typeof deliveryId !== "string" ||
      !deliveryId.trim() ||
      typeof recipientName !== "string" ||
      !recipientName.trim() ||
      typeof confirmation !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Delivery ID, recipient name, and confirmation are required",
      });
    }

    if (
      (photoUrl !== undefined && typeof photoUrl !== "string") ||
      (signatureUrl !== undefined && typeof signatureUrl !== "string") ||
      (notes !== undefined && typeof notes !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid proof information",
      });
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const proof = await createProofOfDelivery(
      {
        deliveryId,
        recipientName,
        confirmation,
        photoUrl,
        signatureUrl,
        notes,
      },
      req.user.id,
      req.user.role
    );

    return res.status(201).json({
      success: true,
      message: "Proof of delivery recorded successfully",
      data: proof,
    });
  } catch (error) {
    if (error instanceof Error) {
      const knownErrors: Record<
        string,
        { status: number; message: string }
      > = {
        DELIVERY_NOT_FOUND: {
          status: 404,
          message: "Delivery not found",
        },
        DELIVERY_NOT_IN_PROGRESS: {
          status: 400,
          message: "Proof can only be submitted for a delivery in progress",
        },
        PROOF_ALREADY_EXISTS: {
          status: 409,
          message: "Proof of delivery has already been recorded",
        },
        DRIVER_NOT_ASSIGNED: {
          status: 403,
          message: "You are not assigned to this delivery",
        },
        DELIVERY_CONFIRMATION_REQUIRED: {
          status: 400,
          message: "Recipient confirmation is required",
        },
      };

      const knownError = knownErrors[error.message];

      if (knownError) {
        return res.status(knownError.status).json({
          success: false,
          message: knownError.message,
        });
      }
    }

    console.error("Create proof of delivery error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to record proof of delivery",
    });
  }
};

// 2. Get proof of delivery
export const getProofOfDeliveryController = async (
  req: Request,
  res: Response
) => {
  try {
    const deliveryId = Array.isArray(req.params.deliveryId)
      ? req.params.deliveryId[0]
      : req.params.deliveryId;

    if (!deliveryId) {
      return res.status(400).json({
        success: false,
        message: "Delivery ID is required",
      });
    }

    const proof = await getProofOfDelivery(deliveryId);

    return res.status(200).json({
      success: true,
      data: proof,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "PROOF_NOT_FOUND"
    ) {
      return res.status(404).json({
        success: false,
        message: "Proof of delivery not found",
      });
    }

    console.error("Get proof of delivery error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve proof of delivery",
    });
  }
};
