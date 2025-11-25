import type { VercelRequest, VercelResponse } from "@vercel/node";
import bcrypt from "bcryptjs";
import { requireAuth } from "../lib/auth.js";
import { prisma } from "../lib/db.js";
import { HttpError, handleApiError, parseJsonBody } from "../lib/http.js";
import { deriveSubscriptionSettings } from "../lib/subscription.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const auth = requireAuth(req, ["MASTER"]);

    if (req.method === "POST") {
      const body = await parseJsonBody<{
        slug?: string;
        coupleUsername?: string;
        couplePassword?: string;
        subscriptionType?: "BEGINNER" | "PRO" | "ULTIMATE" | "COIN_SUPER";
        themeCode?: string;
        subthemeCode?: string;
        colorSchemeCode?: string;
        brideName?: string;
        groomName?: string;
        eventDatetime?: string;
        locationName?: string;
        locationAddress?: string;
        locationMapsUrl?: string;
        story?: string;
        musicUrl?: string | null;
        bankAccountName?: string;
        bankAccountNumber?: string;
      }>(req);

      validateRequired(body);

      const existingUser = await prisma.user.findUnique({
        where: { username: body.coupleUsername! },
      });
      if (existingUser) {
        throw new HttpError(400, "Couple username already exists");
      }

      const existingEvent = await prisma.event.findUnique({
        where: { slug: body.slug! },
      });
      if (existingEvent) {
        throw new HttpError(400, "Event slug already exists");
      }

      const settings = deriveSubscriptionSettings(body.subscriptionType!);
      const passwordHash = await bcrypt.hash(body.couplePassword!, 10);

      const result = await prisma.$transaction(async (tx) => {
        const coupleUser = await tx.user.create({
          data: {
            role: "COUPLE",
            username: body.coupleUsername!,
            passwordHash,
          },
        });

        const event = await tx.event.create({
          data: {
            slug: body.slug!,
            coupleUserId: coupleUser.id,
            brideName: body.brideName!,
            groomName: body.groomName!,
            subscriptionType: body.subscriptionType!,
            themeCode: body.themeCode!,
            subthemeCode: body.subthemeCode!,
            colorSchemeCode: body.colorSchemeCode!,
            eventDatetime: new Date(body.eventDatetime!),
            locationName: body.locationName!,
            locationAddress: body.locationAddress!,
            locationMapsUrl: body.locationMapsUrl!,
            story: body.story!,
            musicUrl: body.musicUrl ?? null,
            bankAccountName: body.bankAccountName!,
            bankAccountNumber: body.bankAccountNumber!,
            galleryLimit: settings.galleryLimit,
            expiresAt: settings.expiresAt,
            canScanBarcode: settings.canScanBarcode,
            canScanNfc: settings.canScanNfc,
          },
        });

        return { coupleUser, event };
      });

      return res.status(200).json({
        createdBy: auth.role,
        coupleUser: {
          id: result.coupleUser.id,
          username: result.coupleUser.username,
        },
        event: result.event,
      });
    }

    if (req.method === "GET") {
      const events = await prisma.event.findMany({
        include: { coupleUser: { select: { id: true, username: true } } },
        orderBy: { createdAt: "desc" },
      });
      return res.status(200).json({ events });
    }

    throw new HttpError(405, "Method not allowed");
  } catch (error) {
    handleApiError(res, error);
  }
}

function validateRequired(body: Record<string, any>) {
  const requiredFields = [
    "slug",
    "coupleUsername",
    "couplePassword",
    "subscriptionType",
    "themeCode",
    "subthemeCode",
    "colorSchemeCode",
    "brideName",
    "groomName",
    "eventDatetime",
    "locationName",
    "locationAddress",
    "locationMapsUrl",
    "story",
    "bankAccountName",
    "bankAccountNumber",
  ];

  for (const field of requiredFields) {
    if (!body[field]) {
      throw new HttpError(400, `${field} is required`);
    }
  }
}
