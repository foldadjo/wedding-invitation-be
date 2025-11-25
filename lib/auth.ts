import type { VercelRequest } from "@vercel/node";
import jwt from "jsonwebtoken";
import { HttpError, getRequiredEnv } from "./http.js";

export type UserRole = "MASTER" | "COUPLE";

export interface AuthPayload {
  userId: string;
  role: UserRole;
  eventId?: string;
  eventSlug?: string;
}

function jwtSecret() {
  return getRequiredEnv("JWT_SECRET");
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, jwtSecret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): AuthPayload {
  try {
    return jwt.verify(token, jwtSecret()) as AuthPayload;
  } catch {
    throw new HttpError(401, "Invalid token");
  }
}

export function requireAuth(
  req: VercelRequest,
  allowedRoles?: UserRole[]
): AuthPayload {
  const header = req.headers.authorization;
  if (!header) {
    throw new HttpError(401, "Missing Authorization header");
  }
  const [scheme, value] = header.split(" ");
  if (scheme !== "Bearer" || !value) {
    throw new HttpError(401, "Invalid Authorization header");
  }

  const payload = verifyToken(value);
  if (allowedRoles && !allowedRoles.includes(payload.role)) {
    throw new HttpError(403, "Forbidden");
  }
  return payload;
}
