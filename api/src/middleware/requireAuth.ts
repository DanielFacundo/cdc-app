import type { Request, RequestHandler } from "express";
import { verifyAccessToken } from "../auth/jwt";

export function getUserId(request: Request): string {
  if (!request.userId) {
    throw new Error("requireAuth must run before this handler");
  }
  return request.userId;
}

export const requireAuth: RequestHandler = (request, response, next) => {
  const authorization = request.get("Authorization");
  if (!authorization || !/^Bearer(?:\s|$)/i.test(authorization)) {
    response.status(401).json({ error: "Authentication required." });
    return;
  }

  const token = authorization.replace(/^Bearer\s*/i, "").trim();
  const userId = verifyAccessToken(token);
  if (!userId) {
    response.status(401).json({ error: "Invalid or expired token." });
    return;
  }

  request.userId = userId;
  next();
};
