import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../../../../lib/db.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
  parseJsonBody,
} from "../../../../../lib/http.js";

const allowedStatuses = ["ATTENDING", "NOT_ATTENDING", "MAYBE", "PENDING"];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    const guestSlug = getQueryParam(req.query.guestSlug);
    if (!slug || !guestSlug) throw new HttpError(400, "slug and guestSlug are required");

    if (req.method !== "POST") {
      throw new HttpError(405, "Method not allowed");
    }

    const body = await parseJsonBody<{ status?: string; message?: string | null }>(
      req
    );
    if (!body.status || !allowedStatuses.includes(body.status)) {
      throw new HttpError(400, "Invalid status");
    }

    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event) return res.status(404).json({ error: "NOT_INVITED" });
    if (event.expiresAt && event.expiresAt < new Date()) {
      throw new HttpError(400, "EVENT_EXPIRED");
    }

    const guest = await prisma.guest.findFirst({
      where: { eventId: event.id, slug: guestSlug },
    });
    if (!guest) return res.status(404).json({ error: "NOT_INVITED" });

    const rsvp = await prisma.rsvp.upsert({
      where: { guestId: guest.id },
      update: { status: body.status as any, message: body.message ?? null },
      create: {
        guestId: guest.id,
        status: body.status as any,
        message: body.message ?? null,
      },
    });

    res.status(200).json({ rsvp });
  } catch (error) {
    handleApiError(res, error);
  }
}
