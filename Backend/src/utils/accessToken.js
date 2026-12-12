
import jwt from "jsonwebtoken";

const issuer = "metrosangam";
const audience = "metrosangam-web";

function getSecret() {
  const secret = process.env.ACCESS_TOKEN_SECRET;

  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error(
      "ACCESS_TOKEN_SECRET must contain at least 32 bytes"
    );
  }

  return secret;
}

export function createAccessToken(userId) {
  return jwt.sign(
    { sub: userId.toString() },
    getSecret(),
    {
      algorithm: "HS256",
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "15m",
      issuer,
      audience,
    }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getSecret(), {
    algorithms: ["HS256"],
    issuer,
    audience,
  });
}
