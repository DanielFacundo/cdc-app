import { Router, type Request } from "express";
import mongoose from "mongoose";
import { getNextMilestone } from "../domain/milestones";
import { getUserId, requireAuth } from "../middleware/requireAuth";
import Dog from "../models/Dog";

type RouteParams = Record<string, string>;
type AggregatedStats = {
  encounters: number;
  dogs: number;
  breeds: number;
};

const router = Router();

router.use(requireAuth);

router.get(
  "/stats",
  async (request: Request<RouteParams, unknown, unknown>, response) => {
    const owner = new mongoose.Types.ObjectId(getUserId(request));
    const [stats] = await Dog.aggregate<AggregatedStats>([
      { $match: { owner } },
      {
        $group: {
          _id: null,
          encounters: {
            $sum: { $size: { $ifNull: ["$encounters", []] } },
          },
          dogs: { $sum: 1 },
          breeds: {
            $addToSet: {
              $toLower: {
                $trim: { input: { $ifNull: ["$breed", ""] } },
              },
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          encounters: 1,
          dogs: 1,
          breeds: {
            $size: {
              $filter: {
                input: "$breeds",
                as: "breed",
                cond: { $ne: ["$$breed", ""] },
              },
            },
          },
        },
      },
    ]);

    const encounters = stats?.encounters ?? 0;
    response.json({
      encounters,
      dogs: stats?.dogs ?? 0,
      breeds: stats?.breeds ?? 0,
      nextMilestone: getNextMilestone(encounters),
    });
  },
);

export default router;
