import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../lib/db.js";
import { requireCoupleEvent } from "../../lib/eventAccess.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
  parseJsonBody,
} from "../../lib/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    if (!slug) {
      throw new HttpError(400, "slug is required");
    }

    if (req.method === "GET") {
      const { event } = await requireCoupleEvent(req, slug);
      const fullEvent = await prisma.event.findUnique({
        where: { id: event.id },
        include: {
          media: true,
          guests: {
            select: { id: true, fullName: true, slug: true, qrCodeToken: true },
          },
        },
      });
      return res.status(200).json({ event: fullEvent });
    }

    if (req.method === "PATCH") {
      const { event } = await requireCoupleEvent(req, slug);
      const body = await parseJsonBody<{
        brideName?: string;
        groomName?: string;
        locationName?: string;
        locationAddress?: string;
        locationMapsUrl?: string;
        story?: string;
        bankAccountName?: string;
        bankAccountNumber?: string;
        themeCode?: string;
        subthemeCode?: string;
        colorSchemeCode?: string;
        musicUrl?: string | null;
        eventDatetime?: string;
      }>(req);

      const data: any = {};
      if (body.brideName) data.brideName = body.brideName;
      if (body.groomName) data.groomName = body.groomName;
      if (body.locationName) data.locationName = body.locationName;
      if (body.locationAddress) data.locationAddress = body.locationAddress;
      if (body.locationMapsUrl) data.locationMapsUrl = body.locationMapsUrl;
      if (typeof body.story === "string") data.story = body.story;
      if (body.bankAccountName) data.bankAccountName = body.bankAccountName;
      if (body.bankAccountNumber) data.bankAccountNumber = body.bankAccountNumber;
      if (body.themeCode) data.themeCode = body.themeCode;
      if (body.subthemeCode) data.subthemeCode = body.subthemeCode;
      if (body.colorSchemeCode) data.colorSchemeCode = body.colorSchemeCode;
      if (body.musicUrl !== undefined) data.musicUrl = body.musicUrl;
      if (body.eventDatetime) data.eventDatetime = new Date(body.eventDatetime);

      if (Object.keys(data).length === 0) {
        throw new HttpError(400, "No fields to update");
      }

      const updated = await prisma.event.update({
        where: { id: event.id },
        data,
      });

      return res.status(200).json({ event: updated });
    }

    throw new HttpError(405, "Method not allowed");
  } catch (error) {
    handleApiError(res, error);
  }
}
