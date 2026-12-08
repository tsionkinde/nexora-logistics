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
// GET DELIVERY BY ID
export const getDeliveryById = async (
  deliveryId: string,
  customerId?: string
) => {
  const delivery = await prisma.delivery.findFirst({
    where: {
      id: deliveryId,
      ...(customerId
        ? {
            shipment: {
              order: {
                customerId,
              },
            },
          }
        : {}),
    },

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

      assignments: {
        orderBy: {
          assignedAt: "desc",
        },
        include: {
          driver: {
            select: {
              id: true,
              licenseNumber: true,
              status: true,
              user: {
                select: {
                  fullName: true,
                  phone: true,
                },
              },
            },
          },
          vehicle: {
            select: {
              id: true,
              plateNumber: true,
              model: true,
            },
          },
        },
      },
    },
  });

  return delivery;
};
type DeliveryStatus =
  | "SCHEDULED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "DELIVERED"
  | "FAILED"
  | "RESCHEDULED"
  | "CANCELLED";

interface UpdateDeliveryStatusData {
  deliveryId: string;
  newStatus: DeliveryStatus;
  failureReason?: string;
}

export const updateDeliveryStatus = async (
  data: UpdateDeliveryStatusData
) => {
  return await prisma.$transaction(async (tx) => {
    // 1. Find the delivery
    const delivery = await tx.delivery.findUnique({
      where: {
        id: data.deliveryId,
      },
      include: {
        shipment: true,
      },
    });

    if (!delivery) {
      throw new Error("DELIVERY_NOT_FOUND");
    }
    if (data.newStatus === "DELIVERED") {
  const proof = await tx.proofOfDelivery.findUnique({
    where: {
      deliveryId: delivery.id,
    },
  });

  if (!proof || !proof.confirmation) {
    throw new Error("PROOF_OF_DELIVERY_REQUIRED");
  }
}

    // 2. Define allowed transitions
    const allowedTransitions: Record<DeliveryStatus, DeliveryStatus[]> = {
      SCHEDULED: ["ASSIGNED", "CANCELLED"],
      ASSIGNED: ["IN_PROGRESS", "CANCELLED"],
      IN_PROGRESS: ["DELIVERED", "FAILED"],
      DELIVERED: [],
      FAILED: [],
      RESCHEDULED: [],
      CANCELLED: [],
    };

    if (!allowedTransitions[delivery.status].includes(data.newStatus)) {
      throw new Error("INVALID_DELIVERY_STATUS_TRANSITION");
    }

    // 3. Check that an active assignment exists
    if (data.newStatus === "ASSIGNED") {
      const assignment = await tx.deliveryAssignment.findFirst({
        where: {
          deliveryId: delivery.id,
          status: "ACTIVE",
        },
      });

      if (!assignment) {
        throw new Error("ACTIVE_ASSIGNMENT_REQUIRED");
      }
    }

    // 4. Require a reason when delivery fails
    if (
      data.newStatus === "FAILED" &&
      (!data.failureReason || data.failureReason.trim().length === 0)
    ) {
      throw new Error("FAILURE_REASON_REQUIRED");
    }

    // 5. Update delivery details
    const updatedDelivery = await tx.delivery.update({
      where: {
        id: delivery.id,
      },
      data: {
        status: data.newStatus,

        ...(data.newStatus === "IN_PROGRESS"
          ? { actualStart: new Date() }
          : {}),

        ...(data.newStatus === "DELIVERED" ||
        data.newStatus === "FAILED"
          ? { actualEnd: new Date() }
          : {}),

        ...(data.newStatus === "FAILED"
          ? { failureReason: data.failureReason!.trim() }
          : {}),
      },
    });
    // Close active assignments when a delivery attempt ends
if (
  data.newStatus === "DELIVERED" ||
  data.newStatus === "FAILED" ||
  data.newStatus === "CANCELLED"
) {
  const activeAssignments =
    await tx.deliveryAssignment.findMany({
      where: {
        deliveryId: delivery.id,
        status: "ACTIVE",
      },
      select: {
        driverId: true,
        vehicleId: true,
      },
    });

  // A completed or failed delivery attempt ends its assignment.
  // A cancelled delivery cancels its assignment.
  await tx.deliveryAssignment.updateMany({
    where: {
      deliveryId: delivery.id,
      status: "ACTIVE",
    },
    data: {
      status:
        data.newStatus === "CANCELLED"
          ? "CANCELLED"
          : "COMPLETED",
      unassignedAt: new Date(),
    },
  });

  // Release drivers only when they have no other active assignments.
  for (const assignment of activeAssignments) {
    const otherDriverAssignment =
      await tx.deliveryAssignment.findFirst({
        where: {
          driverId: assignment.driverId,
          status: "ACTIVE",
        },
      });

    if (!otherDriverAssignment) {
      await tx.driver.updateMany({
        where: {
          id: assignment.driverId,
          status: "ON_DELIVERY",
        },
        data: {
          status: "AVAILABLE",
        },
      });
    }

    // Release vehicles only when they have no other active assignments.
    const otherVehicleAssignment =
      await tx.deliveryAssignment.findFirst({
        where: {
          vehicleId: assignment.vehicleId,
          status: "ACTIVE",
        },
      });

    if (!otherVehicleAssignment) {
      await tx.vehicle.updateMany({
        where: {
          id: assignment.vehicleId,
          status: "IN_USE",
        },
        data: {
          status: "AVAILABLE",
        },
      });
    }
  }
}

    // 6. Update shipment status and create tracking history
    let shipmentStatus:
      | "OUT_FOR_DELIVERY"
      | "DELIVERED"
      | "DELIVERY_FAILED"
      | null = null;

    if (data.newStatus === "IN_PROGRESS") {
      shipmentStatus = "OUT_FOR_DELIVERY";
    } else if (data.newStatus === "DELIVERED") {
      shipmentStatus = "DELIVERED";
    } else if (data.newStatus === "FAILED") {
      shipmentStatus = "DELIVERY_FAILED";
    }

    if (shipmentStatus) {
      await tx.shipment.update({
        where: {
          id: delivery.shipmentId,
        },
        data: {
          status: shipmentStatus,
        },
      });

      await tx.trackingEvent.create({
        data: {
          shipmentId: delivery.shipmentId,
          status: shipmentStatus,
          description:
            data.newStatus === "FAILED"
              ? `Delivery failed: ${data.failureReason}`
              : `Shipment status changed to ${shipmentStatus}`,
        },
      });
    }

    // 7. Complete the order when every shipment is delivered
    if (data.newStatus === "DELIVERED") {
      const remainingShipments = await tx.shipment.count({
        where: {
          orderId: delivery.shipment.orderId,
          status: {
            not: "DELIVERED",
          },
        },
      });

      if (remainingShipments === 0) {
        await tx.order.updateMany({
          where: {
            id: delivery.shipment.orderId,
            status: "READY_FOR_DISPATCH",
          },
          data: {
            status: "COMPLETED",
          },
        });
      }
    }

    return updatedDelivery;
  });
};