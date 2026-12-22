import { randomUUID } from "node:crypto";
import { signAccessToken } from "../../src/auth/jwt";
import User from "../../src/models/User";

type TestUserOverrides = {
  googleId?: string;
  email?: string;
  name?: string;
  picture?: string;
};

export async function createTestUser(overrides: TestUserOverrides = {}) {
  const id = randomUUID();
  const user = await User.create({
    googleId: overrides.googleId ?? `test-google-${id}`,
    email: overrides.email ?? `test-${id}@example.com`,
    name: overrides.name ?? "Test User",
    picture: overrides.picture,
  });
  const token = signAccessToken(String(user._id));

  return { user, token, authHeader: `Bearer ${token}` };
}
