import { Router } from "express";
import { z } from "zod";
import { db } from "../db/store.js";
import {
  hashPassword,
  requireAuth,
  sanitizeUser,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();

const SignupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128),
  role: z.string().trim().max(60).optional(),
});

const LoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const ProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address."),
  role: z.string().trim().min(2).max(60),
});

const PasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z
    .string()
    .min(6, "New password must be at least 6 characters.")
    .max(128),
});

router.post("/signup", (req, res) => {
  const parsed = SignupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message || "Invalid signup details.",
    });
    return;
  }

  const existing = db.findUserByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({
      error: "DUPLICATE_ACCOUNT",
      message: "An account with this email already exists.",
    });
    return;
  }

  const user = db.createUser({
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    passwordHash: hashPassword(parsed.data.password),
  });

  const token = signToken(user.id);
  res.status(201).json({
    token,
    user: sanitizeUser(user),
  });
});

router.post("/login", (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message || "Invalid login credentials.",
    });
    return;
  }

  const user = db.findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({
      error: "INVALID_CREDENTIALS",
      message: "Invalid email or password.",
    });
    return;
  }

  const token = signToken(user.id);
  res.json({
    token,
    user: sanitizeUser(user),
  });
});

router.get("/me", requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

router.put("/profile", requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = ProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message || "Invalid profile details.",
    });
    return;
  }

  const userId = req.user!.id;
  const existingByEmail = db.findUserByEmail(parsed.data.email);
  if (existingByEmail && existingByEmail.id !== userId) {
    res.status(409).json({
      error: "EMAIL_IN_USE",
      message: "Another account is already using this email address.",
    });
    return;
  }

  const updated = db.updateUser(userId, {
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
  });

  if (!updated) {
    res.status(404).json({ error: "USER_NOT_FOUND", message: "User not found." });
    return;
  }

  res.json({ user: sanitizeUser(updated) });
});

router.put("/password", requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = PasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message || "Invalid password input.",
    });
    return;
  }

  const fullUser = db.findUserById(req.user!.id);
  if (!fullUser) {
    res.status(404).json({ error: "USER_NOT_FOUND", message: "User not found." });
    return;
  }

  if (!verifyPassword(parsed.data.currentPassword, fullUser.passwordHash)) {
    res.status(401).json({
      error: "INVALID_PASSWORD",
      message: "Current password is incorrect.",
    });
    return;
  }

  db.updateUser(fullUser.id, {
    passwordHash: hashPassword(parsed.data.newPassword),
  });

  res.json({ message: "Password updated successfully." });
});

export default router;
