import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client();

export class InvalidGoogleTokenError extends Error {
  constructor() {
    super("Invalid Google token.");
    this.name = "InvalidGoogleTokenError";
  }
}

export async function verifyGoogleIdToken(idToken: string) {
  const configuredClientIds = process.env.GOOGLE_CLIENT_IDS;
  if (!configuredClientIds?.trim()) {
    throw new Error("GOOGLE_CLIENT_IDS is required to verify Google ID tokens.");
  }

  const audience = configuredClientIds
    .split(",")
    .map((clientId) => clientId.trim())
    .filter(Boolean);

  if (audience.length === 0) {
    throw new Error("GOOGLE_CLIENT_IDS must include at least one client ID.");
  }

  try {
    const ticket = await client.verifyIdToken({ idToken, audience });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new InvalidGoogleTokenError();
    }

    return {
      googleId: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
    };
  } catch (error) {
    if (error instanceof InvalidGoogleTokenError) {
      throw error;
    }
    throw new InvalidGoogleTokenError();
  }
}
