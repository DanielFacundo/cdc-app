import { Router, type Request } from "express";
import mongoose from "mongoose";
import { BREEDS, COLLECTIBLE_BREED_IDS } from "../domain/breeds";
import { getNextMilestone } from "../domain/milestones";
import { getUserId, requireAuth } from "../middleware/requireAuth";
import Dog from "../models/Dog";

type RouteParams = Record<string, string>;
type AggregatedStats = {
  totals: { encounters: number; dogs: number }[];
  breeds: { total: number }[];
};
type AggregatedCollectionBreed = {
  _id: string;
  dogCount: number;
  firstMetAt: Date | null;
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
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                encounters: {
                  $sum: { $size: { $ifNull: ["$encounters", []] } },
                },
                dogs: { $sum: 1 },
              },
            },
            { $project: { _id: 0, encounters: 1, dogs: 1 } },
          ],
          breeds: [
            { $unwind: "$breedIds" },
            { $match: { breedIds: { $in: [...COLLECTIBLE_BREED_IDS] } } },
            { $group: { _id: "$breedIds" } },
            { $count: "total" },
          ],
        },
      },
    ]);

    const totals = stats?.totals[0];
    const encounters = totals?.encounters ?? 0;
    response.json({
      encounters,
      dogs: totals?.dogs ?? 0,
      breeds: stats?.breeds[0]?.total ?? 0,
      nextMilestone: getNextMilestone(encounters),
    });
  },
);

router.get(
  "/collection",
  async (request: Request<RouteParams, unknown, unknown>, response) => {
    const owner = new mongoose.Types.ObjectId(getUserId(request));
    const collection = await Dog.aggregate<AggregatedCollectionBreed>([
      { $match: { owner } },
      {
        $set: {
          _firstMetAt: { $min: "$encounters.date" },
        },
      },
      { $unwind: "$breedIds" },
      { $match: { breedIds: { $in: [...COLLECTIBLE_BREED_IDS] } } },
      {
        $group: {
          _id: { dogId: "$_id", breedId: "$breedIds" },
          firstMetAt: { $min: "$_firstMetAt" },
        },
      },
      {
        $group: {
          _id: "$_id.breedId",
          dogCount: { $sum: 1 },
          firstMetAt: { $min: "$firstMetAt" },
        },
      },
    ]);
    const discoveredBreeds = new Map(
      collection.map((breed) => [breed._id, breed]),
    );
    const items = BREEDS.map((breed) => {
      const discovered = discoveredBreeds.get(breed.id);
      return {
        ...breed,
        discovered: discovered !== undefined,
        dogCount: discovered?.dogCount ?? 0,
        firstMetAt: discovered?.firstMetAt ?? null,
      };
    });

    response.json({
      total: items.length,
      discovered: items.filter((breed) => breed.discovered).length,
      items,
    });
  },
);

export default router;
