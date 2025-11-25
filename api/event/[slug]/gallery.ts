import type { VercelRequest, VercelResponse } from "@vercel/node";
import { MediaType } from "@prisma/client";
import { prisma } from "../../../lib/db.js";
import { requireCoupleEvent } from "../../../lib/eventAccess.js";
import {
  HttpError,
  getQueryParam,
  handleApiError,
  parseJsonBody,
} from "../../../lib/http.js";
import { uploadImage } from "../../../lib/cloudinary.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const slug = getQueryParam(req.query.slug);
    if (!slug) throw new HttpError(400, "slug is required");

    if (req.method !== "POST") {
      throw new HttpError(405, "Method not allowed");
    }

    const { event } = await requireCoupleEvent(req, slug);
    const body = await parseJsonBody<{ file?: string; type?: MediaType }>(req);

    if (!body.file) {
      throw new HttpError(400, "file is required");
    }

    const galleryCount = await prisma.media.count({
      where: { eventId: event.id, type: "GALLERY" },
    });

    if (galleryCount >= event.galleryLimit) {
      throw new HttpError(400, "Gallery limit reached");
    }

    const upload = await uploadImage(body.file);

    const media = await prisma.media.create({
      data: {
        eventId: event.id,
        type: body.type ?? "GALLERY",
        cloudinaryPublicId: upload.public_id,
        url: upload.secure_url,
      },
    });

    res.status(200).json({ media });
  } catch (error) {
    handleApiError(res, error);
  }
}
