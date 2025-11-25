import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../../../../lib/db.js";
import { requireCoupleEvent } from "../../../../lib/eventAccess.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
} from "../../../../lib/http.js";
import { deleteImage } from "../../../../lib/cloudinary.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    const mediaId = getQueryParam(req.query.mediaId);
    if (!slug || !mediaId) {
      throw new HttpError(400, "slug and mediaId are required");
    }

    if (req.method !== "DELETE") {
      throw new HttpError(405, "Method not allowed");
    }

    const { event } = await requireCoupleEvent(req, slug);
    const media = await prisma.media.findUnique({ where: { id: mediaId } });
    if (!media || media.eventId !== event.id) {
      throw new HttpError(404, "Media not found");
    }

    await prisma.media.delete({ where: { id: mediaId } });
    await deleteImage(media.cloudinaryPublicId);

    res.status(200).json({ deleted: mediaId });
  } catch (error) {
    handleApiError(res, error);
  }
}
