import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAuth } from "../../lib/auth.js";
import { prisma } from "../../lib/db.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
  parseJsonBody,
} from "../../lib/http.js";
import { deriveSubscriptionSettings } from "../../lib/subscription.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    requireAuth(req, ["MASTER"]);
    const eventId = getQueryParam(req.query.eventId);
    if (!eventId) {
      throw new HttpError(400, "eventId is required");
    }

    if (req.method !== "PATCH") {
      throw new HttpError(405, "Method not allowed");
    }

    const body = await parseJsonBody<{
      subscriptionType?: "BEGINNER" | "PRO" | "ULTIMATE" | "COIN_SUPER";
      themeCode?: string;
      subthemeCode?: string;
      colorSchemeCode?: string;
      eventDatetime?: string;
      locationName?: string;
      locationAddress?: string;
      locationMapsUrl?: string;
      brideName?: string;
      groomName?: string;
      bankAccountName?: string;
      bankAccountNumber?: string;
      story?: string;
      musicUrl?: string | null;
    }>(req);

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new HttpError(404, "Event not found");
    }

    const data: any = {};
    if (body.subscriptionType && body.subscriptionType !== event.subscriptionType) {
      const settings = deriveSubscriptionSettings(body.subscriptionType);
      data.subscriptionType = body.subscriptionType;
      data.galleryLimit = settings.galleryLimit;
      data.expiresAt = settings.expiresAt;
      data.canScanBarcode = settings.canScanBarcode;
      data.canScanNfc = settings.canScanNfc;
    }

    if (body.themeCode) data.themeCode = body.themeCode;
    if (body.subthemeCode) data.subthemeCode = body.subthemeCode;
    if (body.colorSchemeCode) data.colorSchemeCode = body.colorSchemeCode;
    if (body.eventDatetime) data.eventDatetime = new Date(body.eventDatetime);
    if (body.locationName) data.locationName = body.locationName;
    if (body.locationAddress) data.locationAddress = body.locationAddress;
    if (body.locationMapsUrl) data.locationMapsUrl = body.locationMapsUrl;
    if (body.brideName) data.brideName = body.brideName;
    if (body.groomName) data.groomName = body.groomName;
    if (body.bankAccountName) data.bankAccountName = body.bankAccountName;
    if (body.bankAccountNumber) data.bankAccountNumber = body.bankAccountNumber;
    if (typeof body.story === "string") data.story = body.story;
    if (body.musicUrl !== undefined) data.musicUrl = body.musicUrl;

    if (Object.keys(data).length === 0) {
      throw new HttpError(400, "No fields to update");
    }

    const updated = await prisma.event.update({
      where: { id: eventId },
      data,
    });

    res.status(200).json({ event: updated });
  } catch (error) {
    handleApiError(res, error);
  }
}
