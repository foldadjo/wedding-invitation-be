import type { Event } from "@prisma/client";
import type { VercelRequest } from "@vercel/node";
import { requireAuth } from "./auth.js";
import { prisma } from "./db.js";
import { HttpError } from "./http.js";

export async function requireCoupleEvent(
  req: VercelRequest,
  slug: string
): Promise<{ event: Event; authEventMatch: boolean }> {
  const auth = requireAuth(req, ["COUPLE"]);

  const event = await prisma.event.findUnique({
    where: { slug },
  });
  if (!event) {
    throw new HttpError(404, "Event not found");
  }

  if (event.coupleUserId !== auth.userId) {
    throw new HttpError(403, "Forbidden");
  }

  const authEventMatch =
    auth.eventId === event.id || auth.eventSlug === event.slug;

  return { event, authEventMatch };
}
