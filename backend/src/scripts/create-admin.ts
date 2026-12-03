
import "dotenv/config";
import { prisma } from "../config/database.js";
import { hashPassword } from "../utils/password.js";

const createAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be configured");
    }

    if (password.length < 12) {
      throw new Error("Admin password must be at least 12 characters");
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check whether this email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new Error("A user with this email already exists");
    }

    // Hash the password before storing it
    const passwordHash = await hashPassword(password);

    // Create the administrator
    const admin = await prisma.user.create({
      data: {
        fullName: "System Administrator",
        email: normalizedEmail,
        passwordHash,
        role: "ADMIN",
        status: "ACTIVE",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
      },
    });

    console.log("Admin account created successfully!");
    console.log(admin);
  } catch (error) {
    console.error("Failed to create admin:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

createAdmin();
