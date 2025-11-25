import type { VercelRequest, VercelResponse } from "@vercel/node";
import { signToken } from "../lib/auth.js";
import { HttpError, handleApiError, parseJsonBody } from "../lib/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "POST") {
      throw new HttpError(405, "Method not allowed");
    }

    const { username, password } = await parseJsonBody<{
      username?: string;
      password?: string;
    }>(req);

    if (!username || !password) {
      throw new HttpError(400, "username and password are required");
    }

    const masterUsername = process.env.MASTER_USERNAME;
    const masterPassword = process.env.MASTER_PASSWORD;

    if (!masterUsername || !masterPassword) {
      throw new Error("MASTER_USERNAME and MASTER_PASSWORD must be set");
    }

    if (username !== masterUsername || password !== masterPassword) {
      throw new HttpError(401, "Invalid credentials");
    }

    const token = signToken({ userId: "MASTER", role: "MASTER" });
    res.status(200).json({ token, role: "MASTER" });
  } catch (error) {
    handleApiError(res, error);
  }
}
