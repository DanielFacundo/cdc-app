import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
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

function isValidDogId(id: string, response: Response) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    response.status(400).json({ error: "Invalid dog ID." });
    return false;
  }
  return true;
}

router.get("/", async (_request, response) => {
  const dogs = await Dog.find();
  response.json(dogs);
});

router.get("/:id", async (request: Request<DogParams>, response) => {
  if (!isValidDogId(request.params.id, response)) {
    return;
  }

  const dog = await Dog.findById(request.params.id);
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
    const dog = await Dog.create(body);
    response.status(201).json(dog);
  },
);

router.patch(
  "/:id",
  async (request: Request<DogParams, unknown, unknown>, response) => {
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const updates = updateDogSchema.parse(request.body);
    const dog = await Dog.findByIdAndUpdate(
      request.params.id,
      { $set: updates },
      { new: true, runValidators: true },
    );
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }
    response.json(dog);
  },
);

router.delete("/:id", async (request: Request<DogParams>, response) => {
  if (!isValidDogId(request.params.id, response)) {
    return;
  }

  const dog = await Dog.findByIdAndDelete(request.params.id);
  if (!dog) {
    response.status(404).json({ error: "Dog not found." });
    return;
  }
  response.status(204).end();
});

router.post(
  "/:id/encounters",
  async (request: Request<DogParams, unknown, unknown>, response) => {
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const encounter = encounterSchema.parse(request.body);
    const dog = await Dog.findByIdAndUpdate(
      request.params.id,
      { $push: { encounters: encounter } },
      { new: true, runValidators: true },
    );
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }
    response.status(201).json(dog);
  },
);

export default router;
