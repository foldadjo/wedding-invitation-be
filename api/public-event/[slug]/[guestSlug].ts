import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../../../lib/db.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
} from "../../../../lib/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    const guestSlug = getQueryParam(req.query.guestSlug);
    if (!slug || !guestSlug) {
      throw new HttpError(400, "slug and guestSlug are required");
    }

    if (req.method !== "GET") {
      throw new HttpError(405, "Method not allowed");
    }

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        media: true,
        comments: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });

    if (!event) {
      return res.status(404).json({ error: "NOT_INVITED" });
    }

    if (event.expiresAt && event.expiresAt < new Date()) {
      throw new HttpError(400, "EVENT_EXPIRED");
    }

    const guest = await prisma.guest.findFirst({
      where: { eventId: event.id, slug: guestSlug },
      include: { rsvps: true },
    });

    if (!guest) {
      return res.status(404).json({ error: "NOT_INVITED" });
    }

    const rsvp = guest.rsvps[0] ?? null;

    res.status(200).json({
      event: {
        slug: event.slug,
        brideName: event.brideName,
        groomName: event.groomName,
        subscriptionType: event.subscriptionType,
        themeCode: event.themeCode,
        subthemeCode: event.subthemeCode,
        colorSchemeCode: event.colorSchemeCode,
        eventDatetime: event.eventDatetime,
        locationName: event.locationName,
        locationAddress: event.locationAddress,
        locationMapsUrl: event.locationMapsUrl,
        story: event.story,
        musicUrl: event.musicUrl,
        galleryLimit: event.galleryLimit,
        canScanBarcode: event.canScanBarcode,
        canScanNfc: event.canScanNfc,
        expiresAt: event.expiresAt,
        media: event.media,
      },
      guest: {
        id: guest.id,
        fullName: guest.fullName,
        slug: guest.slug,
        invitationUrl: guest.invitationUrl,
        rsvp,
      },
      comments: event.comments,
    });
  } catch (error) {
    handleApiError(res, error);
  }
}
