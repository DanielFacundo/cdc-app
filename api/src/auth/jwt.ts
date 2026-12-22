import jwt, { JsonWebTokenError } from "jsonwebtoken";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is required to sign and verify access tokens.");
  }
  return secret;
}

export function signAccessToken(userId: string) {
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign(
    {},
    getJwtSecret(),
    {
      subject: userId,
      expiresIn: expiresIn as jwt.SignOptions["expiresIn"],
      algorithm: "HS256",
    },
  );
}

export function verifyAccessToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });
    if (typeof payload === "string") {
      return null;
    }
    return payload.sub ?? null;
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      return null;
    }
    throw error;
  }
}
