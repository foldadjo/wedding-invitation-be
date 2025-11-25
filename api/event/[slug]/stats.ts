import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../../lib/db.js";
import { requireCoupleEvent } from "../../../lib/eventAccess.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
} from "../../../lib/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    if (!slug) throw new HttpError(400, "slug is required");

    if (req.method !== "GET") {
      throw new HttpError(405, "Method not allowed");
    }

    const { event } = await requireCoupleEvent(req, slug);
    const guests = await prisma.guest.findMany({
      where: { eventId: event.id },
      include: { rsvps: true },
    });

    let attending = 0;
    let notAttending = 0;
    let maybe = 0;
    let pending = 0;
    let checkedIn = 0;

    guests.forEach((g) => {
      const rsvp = g.rsvps[0];
      if (!rsvp) {
        pending += 1;
      } else {
        if (rsvp.status === "ATTENDING") attending += 1;
        else if (rsvp.status === "NOT_ATTENDING") notAttending += 1;
        else if (rsvp.status === "MAYBE") maybe += 1;
        else pending += 1;
      }
      if (g.checkedInAt) checkedIn += 1;
    });

    res.status(200).json({
      stats: {
        totalGuests: guests.length,
        attending,
        notAttending,
        maybe,
        pending,
        checkedIn,
      },
    });
  } catch (error) {
    handleApiError(res, error);
  }
}
