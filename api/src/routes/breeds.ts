import { Router, type Request } from "express";
import { BREEDS, MIXED_UNKNOWN } from "../domain/breeds";
import { requireAuth } from "../middleware/requireAuth";

type RouteParams = Record<string, string>;

const router = Router();

router.use(requireAuth);

router.get(
  "/",
  (_request: Request<RouteParams, unknown, unknown>, response) => {
    const breeds = [...BREEDS].sort(
      (first, second) =>
        first.group.localeCompare(second.group) ||
        first.name.localeCompare(second.name),
    );
    response
      .set("Cache-Control", "private, max-age=86400")
      .json({ breeds, mixedUnknown: MIXED_UNKNOWN });
  },
);

export default router;
