
import { prisma } from "../config/database.js";
import { hashPassword } from "../utils/password.js";

type DriverStatus = "AVAILABLE" | "ON_DELIVERY" | "INACTIVE";

interface CreateDriverData {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  licenseNumber: string;
}

interface UpdateDriverData {
  fullName?: string;
  email?: string;
  phone?: string;
  licenseNumber?: string;
  status?: DriverStatus;
}

// 1. Create a driver and the associated user account
export const createDriver = async (data: CreateDriverData) => {
  const email = data.email.trim().toLowerCase();
  const licenseNumber = data.licenseNumber.trim();

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("DRIVER_EMAIL_ALREADY_EXISTS");
  }

  const existingDriver = await prisma.driver.findUnique({
    where: { licenseNumber },
  });

  if (existingDriver) {
    throw new Error("DRIVER_LICENSE_ALREADY_EXISTS");
  }

  const passwordHash = await hashPassword(data.password);

  return await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        fullName: data.fullName.trim(),
        email,
        passwordHash,
        phone: data.phone?.trim() || null,
        role: "DRIVER",
        status: "ACTIVE",
        driver: {
          create: {
            licenseNumber,
            status: "AVAILABLE",
          },
        },
      },
      include: {
        driver: true,
      },
    });

    return {
      id: user.driver!.id,
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      licenseNumber: user.driver!.licenseNumber,
      status: user.driver!.status,
    };
  });
};

// 2. Get all drivers
export const getDrivers = async () => {
  return await prisma.driver.findMany({
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
        },
      },
    },
    orderBy: {
      user: {
        createdAt: "desc",
      },
    },
  });
};

// 3. Get one driver by ID
export const getDriverById = async (driverId: string) => {
  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
        },
      },
      assignments: {
        orderBy: {
          assignedAt: "desc",
        },
        include: {
          delivery: {
            select: {
              id: true,
              status: true,
              scheduledStart: true,
              scheduledEnd: true,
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

  if (!driver) {
    throw new Error("DRIVER_NOT_FOUND");
  }

  return driver;
};

// 4. Update driver information and availability
export const updateDriver = async (
  driverId: string,
  data: UpdateDriverData
) => {
  const existingDriver = await prisma.driver.findUnique({
    where: { id: driverId },
    include: { user: true },
  });

  if (!existingDriver) {
    throw new Error("DRIVER_NOT_FOUND");
  }

  if (data.email) {
    const email = data.email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser && existingUser.id !== existingDriver.userId) {
      throw new Error("DRIVER_EMAIL_ALREADY_EXISTS");
    }
  }

  if (data.licenseNumber) {
    const existingLicense = await prisma.driver.findUnique({
      where: { licenseNumber: data.licenseNumber.trim() },
    });

    if (existingLicense && existingLicense.id !== driverId) {
      throw new Error("DRIVER_LICENSE_ALREADY_EXISTS");
    }
  }

  return await prisma.$transaction(async (tx) => {
    // Update the associated user information
    await tx.user.update({
      where: { id: existingDriver.userId },
      data: {
        ...(data.fullName !== undefined && {
          fullName: data.fullName.trim(),
        }),
        ...(data.email !== undefined && {
          email: data.email.trim().toLowerCase(),
        }),
        ...(data.phone !== undefined && {
          phone: data.phone.trim() || null,
        }),
      },
    });

    // Update the driver profile
    const updatedDriver = await tx.driver.update({
      where: { id: driverId },
      data: {
        ...(data.licenseNumber !== undefined && {
          licenseNumber: data.licenseNumber.trim(),
        }),
        ...(data.status !== undefined && {
          status: data.status,
        }),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            status: true,
          },
        },
      },
    });

    return updatedDriver;
  });
};
