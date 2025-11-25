import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../../lib/db.js";
import { requireCoupleEvent } from "../../../lib/eventAccess.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
  parseJsonBody,
} from "../../../lib/http.js";
import { generateToken, slugify } from "../../../lib/utils.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    if (!slug) throw new HttpError(400, "slug is required");

    if (req.method === "POST") {
      const { event } = await requireCoupleEvent(req, slug);
      const body = await parseJsonBody<{ fullName?: string; phone?: string }>(
        req
      );
      if (!body.fullName) throw new HttpError(400, "fullName is required");

      const baseSlug = slugify(body.fullName);
      let guestSlug = baseSlug || generateToken(4);

      const existing = await prisma.guest.findFirst({
        where: { eventId: event.id, slug: guestSlug },
      });
      if (existing) {
        guestSlug = `${guestSlug}-${Date.now().toString(36)}`;
      }

      const guest = await prisma.guest.create({
        data: {
          eventId: event.id,
          slug: guestSlug,
          fullName: body.fullName,
          phone: body.phone ?? null,
          invitationUrl: `/${event.slug}/${guestSlug}`,
          qrCodeToken: generateToken(16),
        },
      });

      res.status(200).json({ guest });
      return;
    }

    if (req.method === "GET") {
      const { event } = await requireCoupleEvent(req, slug);
      const guests = await prisma.guest.findMany({
        where: { eventId: event.id },
        include: { rsvps: true },
        orderBy: { createdAt: "desc" },
      });

      const result = guests.map((g) => ({
        id: g.id,
        fullName: g.fullName,
        slug: g.slug,
        phone: g.phone,
        invitationUrl: g.invitationUrl,
        qrCodeToken: g.qrCodeToken,
        checkedInAt: g.checkedInAt,
        rsvp: g.rsvps[0] ?? null,
      }));

      res.status(200).json({ guests: result });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  } catch (error) {
    handleApiError(res, error);
  }
}
