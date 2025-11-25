import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { getRequiredEnv } from "./http.js";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  cloudinary.config({
    cloud_name: getRequiredEnv("CLOUDINARY_CLOUD_NAME"),
    api_key: getRequiredEnv("CLOUDINARY_API_KEY"),
    api_secret: getRequiredEnv("CLOUDINARY_API_SECRET"),
    secure: true,
  });
  configured = true;
}

export async function uploadImage(
  file: string
): Promise<Pick<UploadApiResponse, "public_id" | "secure_url">> {
  ensureConfigured();
  return cloudinary.uploader.upload(file, {
    folder: "wedding-invitation",
    resource_type: "image",
  });
}

export async function deleteImage(publicId: string) {
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId, { invalidate: true });
}
