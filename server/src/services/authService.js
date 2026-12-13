/*
 * Authentication business logic.
 *
 * Input comes from authController. This service normalizes and validates
 * credentials, asks the user repository for records, hashes passwords, and
 * returns a token that the client stores for later protected requests.
 */
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import {
  findUserByUsername,
  createUser,
  findUserProfileById,
} from "../repositories/userRepository.js";

const normalizeUsername = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

// JWTs carry identity, but protected data is still guarded by the user ID:
// middleware verifies the signature and expiry before controllers use req.user.
const buildToken = (user) =>
  jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET || "local-dev-secret",
    { expiresIn: "7d" },
  );

export const registerUser = async (input = {}) => {
  // Registration normalizes the username, validates both fields, and checks
  // uniqueness before storing a bcrypt hash rather than the plain password.
  const { username, password } =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const normalizedUsername = normalizeUsername(username);

  if (!normalizedUsername) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      username: "Username is required",
    });
  }

  if (typeof password !== "string" || password.length < 8) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      password: "Password must be at least 8 characters long",
    });
  }

  const existingUser = await findUserByUsername(normalizedUsername);
  if (existingUser) {
    throw new AppError(
      409,
      "CONFLICT",
      "A user with that username already exists",
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await createUser({ username: normalizedUsername, passwordHash });

  return {
    token: buildToken(user),
    user: { id: user.id, username: user.username },
  };
};

export const loginUser = async (input = {}) => {
  const { username, password } =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const normalizedUsername = normalizeUsername(username);

  if (!normalizedUsername) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      username: "Username is required",
    });
  }

  if (typeof password !== "string" || !password) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      password: "Password is required",
    });
  }

  const user = await findUserByUsername(normalizedUsername);
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid username or password");
  }

  // The plain password is never stored. bcrypt compares it with the saved
  // hash and returns only whether the credentials match.
  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid username or password");
  }

  return {
    token: buildToken(user),
    user: { id: user.id, username: user.username },
  };
};

export const getCurrentUser = async (userId) => {
  const user = await findUserProfileById(userId);

  if (!user) {
    throw new AppError(404, "NOT_FOUND", "User not found");
  }

  return user;
};
