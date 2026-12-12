
import User from "../models/User.js";
import { verifyAccessToken } from "../utils/accessToken.js";

export async function isAuthenticated(req, res, next) {
  const authorization = req.headers.authorization;

  if (
    !authorization ||
    !authorization.startsWith("Bearer ")
  ) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  try {
    const token = authorization.slice(7).trim();
    const payload = verifyAccessToken(token);

    if (typeof payload.sub !== "string") {
      throw new Error("Invalid token subject");
    }

    const user = await User.findById(payload.sub)
      .select(
        "name email homeStation usualTravelTime verificationStatus createdAt"
      );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists",
      });
    }

    req.user = user;
    req.userId = user._id;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
}
