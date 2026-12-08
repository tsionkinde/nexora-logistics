
import { prisma } from "../config/database.js";

interface CreateAssignmentData {
  deliveryId: string;
  driverId: string;
  vehicleId: string;
  assignedById: string;
}

type AssignmentStatus = "COMPLETED" | "CANCELLED";

// 1. Create a delivery assignment
export const createAssignment = async (
  data: CreateAssignmentData
) => {
  return await prisma.$transaction(async (tx) => {
    // Find the delivery and its shipment
    const delivery = await tx.delivery.findUnique({
      where: { id: data.deliveryId },
      include: {
        shipment: true,
      },
    });

    if (!delivery) {
      throw new Error("DELIVERY_NOT_FOUND");
    }

    if (delivery.status !== "SCHEDULED") {
      throw new Error("DELIVERY_NOT_SCHEDULED");
    }

    // Check whether this delivery already has an active assignment
    const existingDeliveryAssignment =
      await tx.deliveryAssignment.findFirst({
        where: {
          deliveryId: data.deliveryId,
          status: "ACTIVE",
        },
      });

    if (existingDeliveryAssignment) {
      throw new Error("DELIVERY_ALREADY_ASSIGNED");
    }

    // Find the driver and their user account
    const driver = await tx.driver.findUnique({
      where: { id: data.driverId },
      include: {
        user: true,
      },
    });

    if (!driver) {
      throw new Error("DRIVER_NOT_FOUND");
    }

    if (
      driver.status !== "AVAILABLE" ||
      driver.user.status !== "ACTIVE"
    ) {
      throw new Error("DRIVER_NOT_AVAILABLE");
    }

    // Find the vehicle
    const vehicle = await tx.vehicle.findUnique({
      where: { id: data.vehicleId },
    });

    if (!vehicle) {
      throw new Error("VEHICLE_NOT_FOUND");
    }

    if (vehicle.status !== "AVAILABLE") {
      throw new Error("VEHICLE_NOT_AVAILABLE");
    }

    // Check vehicle capacity
    if (
      delivery.shipment.weightKg !== null &&
      Number(delivery.shipment.weightKg) >
        Number(vehicle.capacityKg)
    ) {
      throw new Error("VEHICLE_CAPACITY_INSUFFICIENT");
    }

    // Check driver scheduling conflicts
    const driverConflict =
      await tx.deliveryAssignment.findFirst({
        where: {
          driverId: data.driverId,
          status: "ACTIVE",
          plannedStart: {
            lt: delivery.scheduledEnd,
          },
          plannedEnd: {
            gt: delivery.scheduledStart,
          },
        },
      });

    if (driverConflict) {
      throw new Error("DRIVER_SCHEDULE_CONFLICT");
    }

    // Check vehicle scheduling conflicts
    const vehicleConflict =
      await tx.deliveryAssignment.findFirst({
        where: {
          vehicleId: data.vehicleId,
          status: "ACTIVE",
          plannedStart: {
            lt: delivery.scheduledEnd,
          },
          plannedEnd: {
            gt: delivery.scheduledStart,
          },
        },
      });

    if (vehicleConflict) {
      throw new Error("VEHICLE_SCHEDULE_CONFLICT");
    }

    // Create the assignment
    const assignment = await tx.deliveryAssignment.create({
      data: {
        deliveryId: data.deliveryId,
        driverId: data.driverId,
        vehicleId: data.vehicleId,
        assignedById: data.assignedById,
        status: "ACTIVE",
        plannedStart: delivery.scheduledStart,
        plannedEnd: delivery.scheduledEnd,
      },
      include: {
        driver: {
          include: {
            user: {
              select: {
                fullName: true,
                phone: true,
              },
            },
          },
        },
        vehicle: true,
        delivery: {
          include: {
            shipment: {
              select: {
                trackingNumber: true,
                status: true,
              },
            },
          },
        },
      },
    });

    // Update the delivery status
    await tx.delivery.update({
      where: { id: data.deliveryId },
      data: { status: "ASSIGNED" },
    });

    // Mark the driver and vehicle as occupied
    await tx.driver.update({
      where: { id: data.driverId },
      data: { status: "ON_DELIVERY" },
    });

    await tx.vehicle.update({
      where: { id: data.vehicleId },
      data: { status: "IN_USE" },
    });

    return assignment;
  });
};

// 2. Get all assignments
export const getAssignments = async () => {
  return await prisma.deliveryAssignment.findMany({
    include: {
      driver: {
        include: {
          user: {
            select: {
              fullName: true,
              email: true,
              phone: true,
            },
          },
        },
      },
      vehicle: true,
      delivery: {
        include: {
          shipment: {
            select: {
              trackingNumber: true,
              status: true,
              order: {
                select: {
                  orderNumber: true,
                  recipientName: true,
                  destinationAddress: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      assignedAt: "desc",
    },
  });
};

// 3. Get one assignment
export const getAssignmentById = async (
  assignmentId: string
) => {
  const assignment =
    await prisma.deliveryAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        driver: {
          include: {
            user: {
              select: {
                fullName: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        vehicle: true,
        delivery: {
          include: {
            shipment: {
              select: {
                trackingNumber: true,
                status: true,
                order: {
                  select: {
                    orderNumber: true,
                    recipientName: true,
                    destinationAddress: true,
                  },
                },
              },
            },
          },
        },
      },
    });

  if (!assignment) {
    throw new Error("ASSIGNMENT_NOT_FOUND");
  }

  return assignment;
};

// 4. Complete or cancel an assignment
export const updateAssignmentStatus = async (
  assignmentId: string,
  newStatus: AssignmentStatus
) => {
  return await prisma.$transaction(async (tx) => {
    const assignment =
      await tx.deliveryAssignment.findUnique({
        where: { id: assignmentId },
      });

    if (!assignment) {
      throw new Error("ASSIGNMENT_NOT_FOUND");
    }

    if (assignment.status !== "ACTIVE") {
      throw new Error("ASSIGNMENT_NOT_ACTIVE");
    }

    const updatedAssignment =
      await tx.deliveryAssignment.update({
        where: { id: assignmentId },
        data: {
          status: newStatus,
          unassignedAt: new Date(),
        },
      });

    // Release the driver if they have no other active assignments
    const otherDriverAssignment =
      await tx.deliveryAssignment.findFirst({
        where: {
          driverId: assignment.driverId,
          status: "ACTIVE",
        },
      });

    if (!otherDriverAssignment) {
      await tx.driver.update({
        where: { id: assignment.driverId },
        data: { status: "AVAILABLE" },
      });
    }

    // Release the vehicle if it has no other active assignments
    const otherVehicleAssignment =
      await tx.deliveryAssignment.findFirst({
        where: {
          vehicleId: assignment.vehicleId,
          status: "ACTIVE",
        },
      });

    if (!otherVehicleAssignment) {
      await tx.vehicle.update({
        where: { id: assignment.vehicleId },
        data: { status: "AVAILABLE" },
      });
    }

    // If the assignment was cancelled, return the delivery to SCHEDULED
    if (newStatus === "CANCELLED") {
      await tx.delivery.updateMany({
        where: {
          id: assignment.deliveryId,
          status: "ASSIGNED",
        },
        data: {
          status: "SCHEDULED",
        },
      });
    }

    return updatedAssignment;
  });
};
