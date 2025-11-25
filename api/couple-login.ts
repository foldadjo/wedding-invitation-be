import type { VercelRequest, VercelResponse } from "@vercel/node";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/db.js";
import { signToken } from "../lib/auth.js";
import { HttpError, handleApiError, parseJsonBody } from "../lib/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "POST") {
      throw new HttpError(405, "Method not allowed");
    }

    const { username, password } = await parseJsonBody<{
      username?: string;
      password?: string;
    }>(req);

    if (!username || !password) {
      throw new HttpError(400, "username and password are required");
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || user.role !== "COUPLE") {
      throw new HttpError(401, "Invalid credentials");
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new HttpError(401, "Invalid credentials");
    }

    const event = await prisma.event.findFirst({
      where: { coupleUserId: user.id },
      select: { id: true, slug: true },
    });

    const token = signToken({
      userId: user.id,
      role: "COUPLE",
      eventId: event?.id,
      eventSlug: event?.slug,
    });

    res.status(200).json({
      token,
      role: "COUPLE",
      event,
    });
  } catch (error) {
    handleApiError(res, error);
  }
}
