
import { prisma } from "../config/database.js";
import { hashPassword } from "../utils/password.js";
import jwt, { type SignOptions } from "jsonwebtoken";
import { comparePassword } from "../utils/password.js";

interface RegisterUserData {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

export const loginUser = async (email: string, password: string) => {
  // Find the user by email
  const user = await prisma.user.findUnique({
    where: {
      email: email.trim().toLowerCase(),
    },
  });

  // Reject if the account does not exist
  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  // Compare the entered password with the stored hash
  const isPasswordCorrect = await comparePassword(
    password,
    user.passwordHash
  );

  if (!isPasswordCorrect) {
    throw new Error("INVALID_CREDENTIALS");
  }

  // Check whether the account is active
  if (user.status !== "ACTIVE") {
    throw new Error("ACCOUNT_INACTIVE");
  }

  // Read the JWT secret from environment variables
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET_NOT_CONFIGURED");
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || "1d";

  // Generate the access token
  const token = jwt.sign(
    {
      userId: user.id,
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: expiresIn as SignOptions["expiresIn"],
    }
  );

  // Return the token and safe user information
  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
    },
  };
};

export const registerUser = async (data: RegisterUserData) => {
  const email = data.email.trim().toLowerCase();

  // Check whether this email is already registered
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  // Hash the user's password
  const passwordHash = await hashPassword(data.password);

  // Save the user in PostgreSQL
  const user = await prisma.user.create({
    data: {
      fullName: data.fullName.trim(),
      email,
      passwordHash,
      phone: data.phone?.trim() || null,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });

  return user;
};
