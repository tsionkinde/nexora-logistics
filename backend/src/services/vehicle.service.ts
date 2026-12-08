
import { prisma } from "../config/database.js";

type VehicleStatus =
  | "AVAILABLE"
  | "IN_USE"
  | "MAINTENANCE"
  | "INACTIVE";

interface CreateVehicleData {
  plateNumber: string;
  model: string;
  capacityKg: number;
}

interface UpdateVehicleData {
  plateNumber?: string;
  model?: string;
  capacityKg?: number;
  status?: VehicleStatus;
}

// 1. Register a vehicle
export const createVehicle = async (data: CreateVehicleData) => {
  const plateNumber = data.plateNumber.trim().toUpperCase();

  const existingVehicle = await prisma.vehicle.findUnique({
    where: { plateNumber },
  });

  if (existingVehicle) {
    throw new Error("VEHICLE_PLATE_ALREADY_EXISTS");
  }

  return await prisma.vehicle.create({
    data: {
      plateNumber,
      model: data.model.trim(),
      capacityKg: data.capacityKg,
      status: "AVAILABLE",
    },
  });
};

// 2. Get all vehicles
export const getVehicles = async () => {
  return await prisma.vehicle.findMany({
    include: {
      assignments: {
        where: {
          status: "ACTIVE",
        },
        select: {
          id: true,
          plannedStart: true,
          plannedEnd: true,
          status: true,
          delivery: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      },
    },
    orderBy: {
      plateNumber: "asc",
    },
  });
};

// 3. Get one vehicle by ID
export const getVehicleById = async (vehicleId: string) => {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    include: {
      assignments: {
        orderBy: {
          assignedAt: "desc",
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
          delivery: {
            select: {
              id: true,
              status: true,
              scheduledStart: true,
              scheduledEnd: true,
            },
          },
        },
      },
    },
  });

  if (!vehicle) {
    throw new Error("VEHICLE_NOT_FOUND");
  }

  return vehicle;
};

// 4. Update vehicle information
export const updateVehicle = async (
  vehicleId: string,
  data: UpdateVehicleData
) => {
  const existingVehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
  });

  if (!existingVehicle) {
    throw new Error("VEHICLE_NOT_FOUND");
  }

  if (data.plateNumber) {
    const plateNumber = data.plateNumber.trim().toUpperCase();

    const duplicate = await prisma.vehicle.findUnique({
      where: { plateNumber },
    });

    if (duplicate && duplicate.id !== vehicleId) {
      throw new Error("VEHICLE_PLATE_ALREADY_EXISTS");
    }
  }

  // Prevent making a vehicle available while it has an active assignment.
  if (data.status === "AVAILABLE") {
    const activeAssignment = await prisma.deliveryAssignment.findFirst({
      where: {
        vehicleId,
        status: "ACTIVE",
      },
    });

    if (activeAssignment) {
      throw new Error("VEHICLE_HAS_ACTIVE_ASSIGNMENT");
    }
  }

  return await prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      ...(data.plateNumber !== undefined && {
        plateNumber: data.plateNumber.trim().toUpperCase(),
      }),
      ...(data.model !== undefined && {
        model: data.model.trim(),
      }),
      ...(data.capacityKg !== undefined && {
        capacityKg: data.capacityKg,
      }),
      ...(data.status !== undefined && {
        status: data.status,
      }),
    },
  });
};
