import { Router, type Request } from "express";
import { z } from "zod";
import { InvalidGoogleTokenError, verifyGoogleIdToken } from "../auth/google";
import { signAccessToken } from "../auth/jwt";
import { requireAuth } from "../middleware/requireAuth";
import User from "../models/User";

type RouteParams = Record<string, string>;

const googleSignInSchema = z.object({
  idToken: z.string().trim().min(1),
});

const router = Router();

router.post(
  "/google",
  async (request: Request<RouteParams, unknown, unknown>, response) => {
    const { idToken } = googleSignInSchema.parse(request.body);

    let googleUser: Awaited<ReturnType<typeof verifyGoogleIdToken>>;
    try {
      googleUser = await verifyGoogleIdToken(idToken);
    } catch (error) {
      if (error instanceof InvalidGoogleTokenError) {
        response.status(401).json({ error: "Invalid Google token." });
        return;
      }
      throw error;
    }

    const user = await User.findOneAndUpdate(
      { googleId: googleUser.googleId },
      {
        $set: {
          email: googleUser.email,
          name: googleUser.name,
          picture: googleUser.picture,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    response
      .status(200)
      .json({ token: signAccessToken(String(user._id)), user });
  },
);

router.get(
  "/me",
  requireAuth,
  async (request: Request<RouteParams>, response) => {
    if (!request.userId) {
      response.status(401).json({ error: "Authentication required." });
      return;
    }

    const user = await User.findById(request.userId);
    if (!user) {
      response.status(401).json({ error: "User no longer exists." });
      return;
    }
    response.json(user);
  },
);

export default router;
