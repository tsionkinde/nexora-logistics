
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

// Convert a plain password into a secure hash
export const hashPassword = async (
  password: string
): Promise<string> => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

// Compare a user's password with the saved hash
export const comparePassword = async (
  password: string,
  hashedPassword: string
): Promise<boolean> => {
  return await bcrypt.compare(password, hashedPassword);
};
