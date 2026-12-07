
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
type ShipmentStatus =
  | "CREATED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "ARRIVED_AT_DESTINATION"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "DELIVERY_FAILED"
  | "RETURNED"
  | "CANCELLED";

interface UpdateShipmentStatusData {
  shipmentId: string;
  newStatus: ShipmentStatus;
  createdById: string;
  description?: string;
  location?: string;
}

export const updateShipmentStatus = async (
  data: UpdateShipmentStatusData
) => {
  return await prisma.$transaction(async (tx) => {
    // 1. Find the shipment
    const shipment = await tx.shipment.findUnique({
      where: {
        id: data.shipmentId,
      },
    });

    if (!shipment) {
      throw new Error("SHIPMENT_NOT_FOUND");
    }

    // 2. Define the permitted status transitions
    const allowedTransitions: Record<ShipmentStatus, ShipmentStatus[]> = {
      CREATED: ["PICKED_UP", "CANCELLED"],
      PICKED_UP: ["IN_TRANSIT", "CANCELLED"],
      IN_TRANSIT: ["ARRIVED_AT_DESTINATION"],
      ARRIVED_AT_DESTINATION: ["OUT_FOR_DELIVERY"],
      OUT_FOR_DELIVERY: ["DELIVERED", "DELIVERY_FAILED"],
      DELIVERED: [],
      DELIVERY_FAILED: ["OUT_FOR_DELIVERY", "RETURNED"],
      RETURNED: [],
      CANCELLED: [],
    };

    // 3. Check whether the requested transition is allowed
    if (!allowedTransitions[shipment.status].includes(data.newStatus)) {
      throw new Error("INVALID_STATUS_TRANSITION");
    }

    // 4. A failed shipment needs a new delivery attempt
    // before it can go OUT_FOR_DELIVERY again.
    if (
      shipment.status === "DELIVERY_FAILED" &&
      data.newStatus === "OUT_FOR_DELIVERY"
    ) {
      const activeAttempt = await tx.delivery.findFirst({
        where: {
          shipmentId: shipment.id,
          status: {
            in: ["SCHEDULED", "ASSIGNED", "IN_PROGRESS"],
          },
        },
        orderBy: {
          attemptNumber: "desc",
        },
      });

      if (!activeAttempt) {
        throw new Error("NEW_DELIVERY_ATTEMPT_REQUIRED");
      }
    }

    // 5. Update the shipment status
    const updatedShipment = await tx.shipment.update({
      where: {
        id: shipment.id,
      },
      data: {
        status: data.newStatus,
      },
    });

    // 6. Automatically create a tracking event
    await tx.trackingEvent.create({
      data: {
        shipmentId: shipment.id,
        createdById: data.createdById,
        status: data.newStatus,
        description:
          data.description?.trim() ||
          `Shipment status changed from ${shipment.status} to ${data.newStatus}`,
        location: data.location?.trim() || null,
      },
    });

    // 7. Complete the order when all its shipments are delivered
    if (data.newStatus === "DELIVERED") {
      const remainingShipments = await tx.shipment.count({
        where: {
          orderId: shipment.orderId,
          status: {
            not: "DELIVERED",
          },
        },
      });

      if (remainingShipments === 0) {
        await tx.order.updateMany({
          where: {
            id: shipment.orderId,
            status: "READY_FOR_DISPATCH",
          },
          data: {
            status: "COMPLETED",
          },
        });
      }
    }

    return updatedShipment;
  });
};
// PUBLIC SHIPMENT TRACKING
export const trackShipmentByNumber = async (
  trackingNumber: string
) => {
  const shipment = await prisma.shipment.findUnique({
    where: {
      trackingNumber: trackingNumber.trim().toUpperCase(),
    },
    select: {
      trackingNumber: true,
      status: true,
      createdAt: true,
      updatedAt: true,

      trackingEvents: {
        select: {
          status: true,
          description: true,
          location: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });

  return shipment;
};
