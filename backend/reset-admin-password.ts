
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./src/config/database.js";

async function resetPassword() {
  try {
    const userId = "cmx6dtbfo00009kuztwjhcw21";
    const newPassword = "Nexora@123";

    // Check that the user exists and is an Admin
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new Error("User not found!");
    }

    if (existingUser.role !== "ADMIN") {
      throw new Error("This user is not an Admin!");
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update the password
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashedPassword },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
      },
    });

    console.log("\nPassword reset successfully!");
    console.log("Name:", updatedUser.fullName);
    console.log("Email:", updatedUser.email);
    console.log("Role:", updatedUser.role);
    console.log("New password:", newPassword);

  } catch (error) {
    console.error("Password reset failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

resetPassword();
