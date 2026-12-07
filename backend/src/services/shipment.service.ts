
import { prisma } from "../config/database.js";
import { randomUUID } from "node:crypto";

interface CreateShipmentData {
  orderId: string;
  packageDescription?: string;
  weightKg?: number;
}

export const createShipment = async (
  data: CreateShipmentData,
  createdById: string
) => {
  return await prisma.$transaction(async (tx) => {

    // 1. Check whether the order exists
    const order = await tx.order.findUnique({
      where: {
        id: data.orderId,
      },
    });

    if (!order) {
      throw new Error("ORDER_NOT_FOUND");
    }

    // 2. Check whether the order can receive shipments
    if (
      order.status === "PENDING" ||
      order.status === "CANCELLED" ||
      order.status === "COMPLETED"
    ) {
      throw new Error("ORDER_NOT_READY_FOR_SHIPMENT");
    }

    // 3. Generate a unique tracking number
    const trackingNumber =
      `SHP-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;

    // 4. Create the shipment
    const shipment = await tx.shipment.create({
      data: {
        trackingNumber,
        orderId: data.orderId,
        packageDescription: data.packageDescription?.trim() || null,
        weightKg: data.weightKg ?? null,
      },
    });

    // 5. Record the initial tracking event
    await tx.trackingEvent.create({
      data: {
        shipmentId: shipment.id,
        createdById,
        status: "CREATED",
        description: "Shipment created successfully",
      },
    });

    return shipment;
  });
};

export const getShipments = async (customerId?: string) => {
  const shipments = await prisma.shipment.findMany({
    where: customerId
      ? {
          order: {
            customerId: customerId,
          },
        }
      : {},

    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          customerId: true,
          status: true,
          pickupAddress: true,
          destinationAddress: true,
          recipientName: true,
          recipientPhone: true,
        },
      },

      trackingEvents: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });
  

  return shipments;
};
export const getShipmentById = async (
  shipmentId: string,
  customerId?: string
) => {
  const shipment = await prisma.shipment.findFirst({
    where: {
      id: shipmentId,
      ...(customerId ? { order: { customerId } } : {}),
    },
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          customerId: true,
          status: true,
          pickupAddress: true,
          destinationAddress: true,
          recipientName: true,
          recipientPhone: true,
        },
      },
      trackingEvents: {
        orderBy: {
          createdAt: "desc",
        },
      },
      deliveries: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  return shipment;
};
