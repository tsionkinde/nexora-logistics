
import { prisma } from "../config/database.js";

interface CreateProofData {
  deliveryId: string;
  recipientName: string;
  confirmation: boolean;
  photoUrl?: string;
  signatureUrl?: string;
  notes?: string;
}

// 1. Record proof of delivery
export const createProofOfDelivery = async (
  data: CreateProofData,
  userId: string,
  userRole: "ADMIN" | "STAFF" | "CUSTOMER" | "DRIVER"
) => {
  return await prisma.$transaction(async (tx) => {
    const delivery = await tx.delivery.findUnique({
      where: { id: data.deliveryId },
      include: {
        proofOfDelivery: true,
      },
    });

    if (!delivery) {
      throw new Error("DELIVERY_NOT_FOUND");
    }

    // Proof must be recorded while the delivery is in progress
    if (delivery.status !== "IN_PROGRESS") {
      throw new Error("DELIVERY_NOT_IN_PROGRESS");
    }

    if (delivery.proofOfDelivery) {
      throw new Error("PROOF_ALREADY_EXISTS");
    }

    if (userRole === "DRIVER") {
      const activeAssignment =
        await tx.deliveryAssignment.findFirst({
          where: {
            deliveryId: data.deliveryId,
            status: "ACTIVE",
            driver: {
              userId,
            },
          },
        });

      if (!activeAssignment) {
        throw new Error("DRIVER_NOT_ASSIGNED");
      }
    }

    if (data.confirmation !== true) {
      throw new Error("DELIVERY_CONFIRMATION_REQUIRED");
    }

    const proof = await tx.proofOfDelivery.create({
      data: {
        deliveryId: data.deliveryId,
        recipientName: data.recipientName.trim(),
        confirmation: true,
        photoUrl: data.photoUrl?.trim() || null,
        signatureUrl: data.signatureUrl?.trim() || null,
        notes: data.notes?.trim() || null,
        deliveredAt: new Date(),
      },
    });

    return proof;
  });
};

// 2. Get proof of delivery
export const getProofOfDelivery = async (
  deliveryId: string
) => {
  const proof = await prisma.proofOfDelivery.findUnique({
    where: {
      deliveryId,
    },
    include: {
      delivery: {
        select: {
          id: true,
          status: true,
          shipment: {
            select: {
              id: true,
              trackingNumber: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (!proof) {
    throw new Error("PROOF_NOT_FOUND");
  }

  return proof;
};
