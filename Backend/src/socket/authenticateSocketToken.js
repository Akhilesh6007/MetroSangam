import User from "../models/User.js";
import { verifyAccessToken } from "../utils/accessToken.js";

const objectIdPattern = /^[a-f\d]{24}$/i;

export async function authenticateSocketToken(token) {
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("Authentication required");
  }

  try {
    const payload = verifyAccessToken(token.trim());

    if (
      typeof payload.sub !== "string" ||
      !objectIdPattern.test(payload.sub)
    ) {
      throw new Error("Invalid token subject");
    }

    const user = await User.findById(payload.sub)
      .select("_id")
      .lean();

    if (!user) {
      throw new Error("User no longer exists");
    }

    return user._id.toString();
  } catch {
    throw new Error("Invalid or expired access token");
  }
}
