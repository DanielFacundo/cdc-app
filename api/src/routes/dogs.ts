import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { getUserId, requireAuth } from "../middleware/requireAuth";
import Dog from "../models/Dog";

type DogParams = { id: string };
type RouteParams = Record<string, string>;

const encounterSchema = z.object({
  date: z
    .iso.datetime({ offset: true })
    .transform((value) => new Date(value)),
  location: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

const createDogSchema = z.object({
  name: z.string().trim().min(1),
  breed: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  encounters: z.array(encounterSchema).optional().default([]),
});

const updateDogSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    breed: z.string().trim().optional(),
    notes: z.string().trim().optional(),
    encounters: z.array(encounterSchema).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

const router = Router();

router.use(requireAuth);

function isValidDogId(id: string, response: Response) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    response.status(400).json({ error: "Invalid dog ID." });
    return false;
  }
  return true;
}

router.get(
  "/",
  async (request: Request<RouteParams>, response) => {
    const userId = getUserId(request);
    const dogs = await Dog.find({ owner: userId });
    response.json(dogs);
  },
);

router.get("/:id", async (request: Request<DogParams>, response) => {
  const userId = getUserId(request);
  if (!isValidDogId(request.params.id, response)) {
    return;
  }

  const dog = await Dog.findOne({ _id: request.params.id, owner: userId });
  if (!dog) {
    response.status(404).json({ error: "Dog not found." });
    return;
  }
  response.json(dog);
});

router.post(
  "/",
  async (request: Request<RouteParams, unknown, unknown>, response) => {
    const body = createDogSchema.parse(request.body);
    const dog = await Dog.create({ ...body, owner: getUserId(request) });
    response.status(201).json(dog);
  },
);

router.patch(
  "/:id",
  async (request: Request<DogParams, unknown, unknown>, response) => {
    const userId = getUserId(request);
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const updates = updateDogSchema.parse(request.body);
    const dog = await Dog.findOneAndUpdate(
      { _id: request.params.id, owner: userId },
      { $set: updates },
      { returnDocument: "after", runValidators: true },
    );
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }
    response.json(dog);
  },
);

router.delete(
  "/:id",
  async (request: Request<DogParams>, response) => {
    const userId = getUserId(request);
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const dog = await Dog.findOneAndDelete({
      _id: request.params.id,
      owner: userId,
    });
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }
    response.status(204).end();
  },
);

router.post(
  "/:id/encounters",
  async (request: Request<DogParams, unknown, unknown>, response) => {
    const userId = getUserId(request);
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const encounter = encounterSchema.parse(request.body);
    const dog = await Dog.findOneAndUpdate(
      { _id: request.params.id, owner: userId },
      { $push: { encounters: encounter } },
      { returnDocument: "after", runValidators: true },
    );
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }
    response.status(201).json(dog);
  },
);

export default router;
