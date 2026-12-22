import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { verifyGoogleIdTokenMock } = vi.hoisted(() => ({
  verifyGoogleIdTokenMock: vi.fn(),
}));

vi.mock("../../src/auth/google", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/auth/google")>();
  return {
    ...actual,
    verifyGoogleIdToken: verifyGoogleIdTokenMock,
  };
});

import { InvalidGoogleTokenError, verifyGoogleIdToken } from "../../src/auth/google";
import { signAccessToken } from "../../src/auth/jwt";
import app from "../../src/app";
import User from "../../src/models/User";

const googleUser = {
  googleId: "google-user-1",
  email: "person@example.com",
  name: "Test Person",
  picture: "https://example.com/picture.jpg",
};

describe("POST /auth/google", () => {
  beforeEach(() => {
    vi.mocked(verifyGoogleIdToken).mockReset();
    vi.mocked(verifyGoogleIdToken).mockResolvedValue(googleUser);
  });

  it("creates one user and returns an access token", async () => {
    const response = await request(app)
      .post("/auth/google")
      .send({ idToken: "google-id-token" });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      googleId: googleUser.googleId,
      email: googleUser.email,
      name: googleUser.name,
    });
    expect(await User.countDocuments()).toBe(1);
  });

  it("reuses the user and updates their name on a later sign-in", async () => {
    const firstResponse = await request(app)
      .post("/auth/google")
      .send({ idToken: "first-token" });
    vi.mocked(verifyGoogleIdToken).mockResolvedValue({
      ...googleUser,
      name: "Updated Person",
    });

    const secondResponse = await request(app)
      .post("/auth/google")
      .send({ idToken: "second-token" });

    expect(secondResponse.status).toBe(200);
    expect(secondResponse.body.user._id).toBe(firstResponse.body.user._id);
    expect(secondResponse.body.user.name).toBe("Updated Person");
    expect(await User.countDocuments()).toBe(1);
  });

  it("puts the user's ID in the access token subject", async () => {
    const response = await request(app)
      .post("/auth/google")
      .send({ idToken: "google-id-token" });
    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET!);

    expect(payload).toMatchObject({ sub: response.body.user._id });
  });

  it("returns 401 for a rejected Google token without creating a user", async () => {
    vi.mocked(verifyGoogleIdToken).mockRejectedValue(
      new InvalidGoogleTokenError(),
    );

    const response = await request(app)
      .post("/auth/google")
      .send({ idToken: "bad-token" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Invalid Google token." });
    expect(await User.countDocuments()).toBe(0);
  });

  it("returns a zod issue for missing idToken without verifying", async () => {
    const response = await request(app).post("/auth/google").send({});

    expect(response.status).toBe(400);
    expect(response.body.issues[0].path).toBe("idToken");
    expect(verifyGoogleIdToken).not.toHaveBeenCalled();
  });
});

describe("GET /auth/me", () => {
  it("returns the authenticated user", async () => {
    const user = await User.create(googleUser);

    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${signAccessToken(String(user._id))}`);

    expect(response.status).toBe(200);
    expect(response.body._id).toBe(String(user._id));
    expect(response.body.email).toBe(googleUser.email);
  });

  it("returns 401 when no token is provided", async () => {
    const response = await request(app).get("/auth/me");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Authentication required." });
  });

  it("returns 401 when the token was signed with another secret", async () => {
    const user = await User.create(googleUser);
    const token = jwt.sign({}, "wrong-secret", {
      subject: String(user._id),
      algorithm: "HS256",
    });

    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Invalid or expired token." });
  });

  it("returns 401 for an expired token", async () => {
    const user = await User.create(googleUser);
    const token = jwt.sign({}, process.env.JWT_SECRET!, {
      subject: String(user._id),
      expiresIn: -1,
      algorithm: "HS256",
    });

    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Invalid or expired token." });
  });

  it("returns 401 when the token's user has been deleted", async () => {
    const user = await User.create(googleUser);
    const token = signAccessToken(String(user._id));
    await User.findByIdAndDelete(user._id);

    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "User no longer exists." });
  });
});
