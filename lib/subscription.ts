import type { SubscriptionType } from "@prisma/client";

export interface SubscriptionSettings {
  galleryLimit: number;
  expiresAt: Date | null;
  canScanBarcode: boolean;
  canScanNfc: boolean;
}

export function deriveSubscriptionSettings(
  subscriptionType: SubscriptionType,
  createdAt: Date = new Date()
): SubscriptionSettings {
  switch (subscriptionType) {
    case "BEGINNER":
      return {
        galleryLimit: 5,
        expiresAt: addMonths(createdAt, 6),
        canScanBarcode: false,
        canScanNfc: false,
      };
    case "PRO":
      return {
        galleryLimit: 10,
        expiresAt: addMonths(createdAt, 12),
        canScanBarcode: false,
        canScanNfc: false,
      };
    case "ULTIMATE":
      return {
        galleryLimit: 20,
        expiresAt: null,
        canScanBarcode: true,
        canScanNfc: false,
      };
    case "COIN_SUPER":
      return {
        galleryLimit: 20,
        expiresAt: null,
        canScanBarcode: true,
        canScanNfc: true,
      };
    default:
      return {
        galleryLimit: 5,
        expiresAt: addMonths(createdAt, 6),
        canScanBarcode: false,
        canScanNfc: false,
      };
  }
}

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}
