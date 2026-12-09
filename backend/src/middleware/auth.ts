import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { db, type UserRecord } from "../db/store.js";

const JWT_SECRET =
  process.env.JWT_SECRET || "briefready-dev-secret-change-in-production";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AuthenticatedRequest extends Request {
  user?: Omit<UserRecord, "passwordHash">;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
}

export function signToken(userId: string): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({ sub: userId, iat: now, exp: now + TOKEN_TTL_SECONDS })
  );
  const data = `${header}.${payload}`;
  const sig = base64UrlEncode(
    crypto.createHmac("sha256", JWT_SECRET).update(data).digest()
  );
  return `${data}.${sig}`;
}

export function verifyToken(token: string): { sub: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const data = `${header}.${payload}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac("sha256", JWT_SECRET).update(data).digest()
    );
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(payload)) as {
      sub?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.exp) return null;
    if (Math.floor(Date.now() / 1000) > decoded.exp) return null;
    return { sub: decoded.sub };
  } catch {
    return null;
  }
}

export function sanitizeUser(
  user: UserRecord
): Omit<UserRecord, "passwordHash"> {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      error: "UNAUTHORIZED",
      message: "Authentication required. Please log in.",
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({
      error: "INVALID_SESSION",
      message: "Your session has expired or is invalid. Please log in again.",
    });
    return;
  }

  const user = db.findUserById(payload.sub);
  if (!user) {
    res.status(401).json({
      error: "USER_NOT_FOUND",
      message: "Account not found. Please log in again.",
    });
    return;
  }

  req.user = sanitizeUser(user);
  next();
}
