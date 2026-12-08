import { prisma } from "../config/database.js";

interface CreateDeliveryData {
  shipmentId: string;
  scheduledStart: Date;
  scheduledEnd: Date;
}

export const createDelivery = async (data: CreateDeliveryData) => {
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

    // 2. Check whether the shipment is ready for delivery
    if (
      shipment.status !== "ARRIVED_AT_DESTINATION" &&
      shipment.status !== "DELIVERY_FAILED"
    ) {
      throw new Error("SHIPMENT_NOT_READY_FOR_DELIVERY");
    }

    // 3. Find the most recent delivery attempt
    const latestDelivery = await tx.delivery.findFirst({
      where: {
        shipmentId: shipment.id,
      },
      orderBy: {
        attemptNumber: "desc",
      },
    });

    // 4. Prevent multiple active delivery attempts
    if (
      latestDelivery &&
      ["SCHEDULED", "ASSIGNED", "IN_PROGRESS"].includes(
        latestDelivery.status
      )
    ) {
      throw new Error("ACTIVE_DELIVERY_EXISTS");
    }

    // 5. A retry is allowed only after a failed attempt
    if (
      shipment.status === "DELIVERY_FAILED" &&
      (!latestDelivery || latestDelivery.status !== "FAILED")
    ) {
      throw new Error("PREVIOUS_ATTEMPT_NOT_FAILED");
    }

    // 6. Calculate the next attempt number
    const attemptNumber = latestDelivery
      ? latestDelivery.attemptNumber + 1
      : 1;

    // 7. Create the delivery attempt
    const delivery = await tx.delivery.create({
      data: {
        shipmentId: shipment.id,
        attemptNumber,
        status: "SCHEDULED",
        scheduledStart: data.scheduledStart,
        scheduledEnd: data.scheduledEnd,
      },
      include: {
        shipment: {
          select: {
            id: true,
            trackingNumber: true,
            status: true,
          },
        },
      },
    });

    return delivery;
  });
};
// GET ALL DELIVERIES
export const getDeliveries = async (customerId?: string) => {
  const deliveries = await prisma.delivery.findMany({
    where: customerId
      ? {
          shipment: {
            order: {
              customerId: customerId,
            },
          },
        }
      : {},

    include: {
      shipment: {
        select: {
          id: true,
          trackingNumber: true,
          status: true,
          order: {
            select: {
              id: true,
              orderNumber: true,
              customerId: true,
              pickupAddress: true,
              destinationAddress: true,
              recipientName: true,
              recipientPhone: true,
            },
          },
        },
      },
    },

    orderBy: {
      scheduledStart: "desc",
    },
  });

  return deliveries;
};