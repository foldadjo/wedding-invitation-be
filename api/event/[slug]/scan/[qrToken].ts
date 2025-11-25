import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../../../lib/db.js";
import { requireCoupleEvent } from "../../../../lib/eventAccess.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
} from "../../../../lib/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    const qrToken = getQueryParam(req.query.qrToken);
    if (!slug || !qrToken) throw new HttpError(400, "slug and qrToken are required");

    if (req.method !== "GET") {
      throw new HttpError(405, "Method not allowed");
    }

    const { event } = await requireCoupleEvent(req, slug);
    if (!event.canScanBarcode) {
      throw new HttpError(403, "Barcode scanning not enabled for this subscription");
    }

    const guest = await prisma.guest.findFirst({
      where: { eventId: event.id, qrCodeToken: qrToken },
    });

    if (!guest) {
      throw new HttpError(404, "Guest not found for this token");
    }

    const updated = await prisma.guest.update({
      where: { id: guest.id },
      data: { checkedInAt: new Date() },
    });

    res.status(200).json({ guest: updated });
  } catch (error) {
    handleApiError(res, error);
  }
}
