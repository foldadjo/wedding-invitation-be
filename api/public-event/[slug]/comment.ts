import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../../../lib/db.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
  parseJsonBody,
} from "../../../../lib/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    if (!slug) throw new HttpError(400, "slug is required");

    if (req.method !== "POST") {
      throw new HttpError(405, "Method not allowed");
    }

    const body = await parseJsonBody<{ guestName?: string; message?: string }>(
      req
    );
    if (!body.guestName || !body.message) {
      throw new HttpError(400, "guestName and message are required");
    }

    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event) return res.status(404).json({ error: "NOT_FOUND" });
    if (event.expiresAt && event.expiresAt < new Date()) {
      throw new HttpError(400, "EVENT_EXPIRED");
    }

    const comment = await prisma.comment.create({
      data: {
        eventId: event.id,
        guestName: body.guestName,
        message: body.message,
      },
    });

    res.status(200).json({ comment });
  } catch (error) {
    handleApiError(res, error);
  }
}
