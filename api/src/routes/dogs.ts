import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { getBreed, isValidBreedId, MIXED_UNKNOWN } from "../domain/breeds";
import { getFriendship } from "../domain/friendship";
import { getUserId, requireAuth } from "../middleware/requireAuth";
import Dog from "../models/Dog";
import User from "../models/User";
import {
  assertPhotoUploadsConfigured,
  createPhotoUploadSignature,
  deleteCloudinaryPhoto,
  getPhotoUrls,
  verifyPhotoUpload,
} from "../services/cloudinary";

type DogParams = { id: string };
type RouteParams = Record<string, string>;
type RecentDogsCursor = {
  lastSeenAt: Date;
  id: mongoose.Types.ObjectId;
};
type RecentDogRow = {
  _id: mongoose.Types.ObjectId;
  name: string;
  breedIds?: string[];
  lastSeenAt: Date;
  encounterCount: number;
  owner: mongoose.Types.ObjectId;
  photoAsset?: {
    publicId: string;
    version: number;
  };
};

const encounterSchema = z.object({
  date: z
    .iso.datetime({ offset: true })
    .transform((value) => new Date(value)),
  location: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

const breedIdsSchema = z
  .array(z.string())
  .min(1, "Select at least one breed.")
  .max(2, "A dog can have at most two breeds.")
  .superRefine((breedIds, context) => {
    breedIds.forEach((id, index) => {
      if (!isValidBreedId(id)) {
        context.addIssue({
          code: "custom",
          path: [index],
          message: `Unknown breed id: ${id}.`,
        });
      }
    });

    if (new Set(breedIds).size !== breedIds.length) {
      context.addIssue({
        code: "custom",
        message: "Breed ids must not contain duplicates.",
      });
    }

    if (breedIds.includes(MIXED_UNKNOWN.id) && breedIds.length > 1) {
      context.addIssue({
        code: "custom",
        message: "Mixed / unknown must be selected by itself.",
      });
    }
  });

const createDogSchema = z.object({
  name: z.string().trim().min(1),
  breedIds: breedIdsSchema.optional(),
  notes: z.string().trim().optional(),
  isPublic: z.boolean().optional(),
  encounters: z.array(encounterSchema).optional().default([]),
});

const updateDogSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    breedIds: breedIdsSchema.optional(),
    notes: z.string().trim().optional(),
    isPublic: z.boolean().optional(),
    encounters: z
      .array(encounterSchema)
      .min(1, "A dog must have at least one encounter.")
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

const photoUploadSchema = z.object({
  publicId: z.string().trim().min(1),
  version: z.number().int().positive(),
  signature: z.string().trim().min(1),
});

const router = Router();

router.use(requireAuth);

function computeLastSeenAt(
  encounters: { date: Date }[],
  fallback: Date,
): Date {
  return (
    encounters.reduce<Date | undefined>(
      (latest, encounter) =>
        !latest || encounter.date.getTime() > latest.getTime()
          ? encounter.date
          : latest,
      undefined,
    ) ?? fallback
  );
}

function decodeRecentDogsCursor(value: string): RecentDogsCursor | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    return null;
  }

  const decoded = Buffer.from(value, "base64url").toString("utf8");
  if (Buffer.from(decoded).toString("base64url") !== value) {
    return null;
  }

  const separator = decoded.lastIndexOf("_");
  if (separator <= 0) {
    return null;
  }

  const dateValue = decoded.slice(0, separator);
  const idValue = decoded.slice(separator + 1);
  const lastSeenAt = new Date(dateValue);
  if (
    !Number.isFinite(lastSeenAt.getTime()) ||
    lastSeenAt.toISOString() !== dateValue ||
    !mongoose.isObjectIdOrHexString(idValue)
  ) {
    return null;
  }

  return {
    lastSeenAt,
    id: new mongoose.Types.ObjectId(idValue),
  };
}

function encodeRecentDogsCursor(dog: RecentDogRow) {
  return Buffer.from(
    `${dog.lastSeenAt.toISOString()}_${dog._id.toString()}`,
  ).toString("base64url");
}

function getFirstName(name: string | null | undefined) {
  return name?.trim().split(/\s+/)[0] || "Someone";
}

const recentDogsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  before: z
    .string()
    .optional()
    .transform((value, context) => {
      if (value === undefined) {
        return undefined;
      }

      const cursor = decodeRecentDogsCursor(value);
      if (!cursor) {
        context.addIssue({ code: "custom", message: "Invalid cursor." });
        return z.NEVER;
      }
      return cursor;
    }),
});

function isValidDogId(id: string, response: Response) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    response.status(400).json({ error: "Invalid dog ID." });
    return false;
  }
  return true;
}

async function cleanupCloudinaryPhoto(publicId: string) {
  try {
    await deleteCloudinaryPhoto(publicId);
  } catch {
    console.error("Cloudinary photo cleanup failed.");
  }
}

router.get(
  "/",
  async (request: Request<RouteParams>, response) => {
    const userId = getUserId(request);
    const dogs = await Dog.find({ owner: userId });
    response.json(dogs);
  },
);

router.get(
  "/recent",
  async (request: Request<RouteParams>, response) => {
    const { limit, before } = recentDogsQuerySchema.parse(request.query);
    const filter: Record<string, unknown> = { isPublic: true };
    if (before) {
      filter.$or = [
        { lastSeenAt: { $lt: before.lastSeenAt } },
        { lastSeenAt: before.lastSeenAt, _id: { $lt: before.id } },
      ];
    }

    const rows = await Dog.aggregate<RecentDogRow>([
      { $match: filter },
      { $sort: { lastSeenAt: -1, _id: -1 } },
      { $limit: limit + 1 },
      {
        $project: {
          _id: 1,
          name: 1,
          breedIds: 1,
          lastSeenAt: 1,
          owner: 1,
          photoAsset: 1,
          encounterCount: {
            $size: { $ifNull: ["$encounters", []] },
          },
        },
      },
    ]);

    const hasMore = rows.length > limit;
    const page = rows.slice(0, limit);
    const owners = await User.find({
      _id: { $in: page.map((dog) => dog.owner) },
    })
      .select({ name: 1 })
      .lean();
    const ownerNames = new Map(
      owners.map((owner) => [String(owner._id), getFirstName(owner.name)]),
    );
    const items = page.map(({ owner, breedIds, photoAsset, ...dog }) => {
      const { encounterCount } = dog;
      const breeds = (breedIds ?? []).flatMap((id) => {
        const breed = getBreed(id);
        return breed ? [{ id: breed.id, name: breed.name }] : [];
      });
      return {
        ...dog,
        breeds,
        photo: photoAsset
          ? getPhotoUrls(photoAsset.publicId, photoAsset.version)
          : null,
        friendship: getFriendship(encounterCount),
        owner: { firstName: ownerNames.get(String(owner)) ?? "Someone" },
      };
    });

    response.json({
      items,
      nextCursor: hasMore ? encodeRecentDogsCursor(page[page.length - 1]) : null,
    });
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
    const now = new Date();
    const encounters =
      body.encounters.length > 0 ? body.encounters : [{ date: now }];
    const dog = await Dog.create({
      ...body,
      encounters,
      owner: getUserId(request),
      lastSeenAt: computeLastSeenAt(encounters, now),
    });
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
    let lastSeenAt: Date | undefined;
    if (updates.encounters !== undefined) {
      const existingDog = await Dog.findOne({
        _id: request.params.id,
        owner: userId,
      }).select({ createdAt: 1 });
      if (!existingDog) {
        response.status(404).json({ error: "Dog not found." });
        return;
      }
      lastSeenAt = computeLastSeenAt(
        updates.encounters,
        existingDog.createdAt,
      );
    }

    const dog = await Dog.findOneAndUpdate(
      { _id: request.params.id, owner: userId },
      {
        $set: {
          ...updates,
          ...(lastSeenAt === undefined ? {} : { lastSeenAt }),
        },
      },
      { returnDocument: "after", runValidators: true },
    );
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }
    response.json(dog);
  },
);

router.post(
  "/:id/photo/signature",
  async (request: Request<DogParams>, response) => {
    const userId = getUserId(request);
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const dog = await Dog.findOne({
      _id: request.params.id,
      owner: userId,
    }).select({ _id: 1 });
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }

    response.json(createPhotoUploadSignature(String(dog._id)));
  },
);

router.put(
  "/:id/photo",
  async (request: Request<DogParams, unknown, unknown>, response) => {
    const userId = getUserId(request);
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const dog = await Dog.findOne({
      _id: request.params.id,
      owner: userId,
    });
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }

    assertPhotoUploadsConfigured();
    const photo = photoUploadSchema.parse(request.body);
    if (!verifyPhotoUpload(String(dog._id), photo)) {
      response.status(400).json({ error: "Invalid photo upload signature." });
      return;
    }

    const previousPhoto = dog.photoAsset;
    dog.photoAsset = {
      publicId: photo.publicId,
      version: photo.version,
    };
    await dog.save();

    if (
      previousPhoto &&
      previousPhoto.publicId !== photo.publicId
    ) {
      await cleanupCloudinaryPhoto(previousPhoto.publicId);
    }

    response.json(dog);
  },
);

router.delete(
  "/:id/photo",
  async (request: Request<DogParams>, response) => {
    const userId = getUserId(request);
    if (!isValidDogId(request.params.id, response)) {
      return;
    }

    const dog = await Dog.findOne({
      _id: request.params.id,
      owner: userId,
    });
    if (!dog) {
      response.status(404).json({ error: "Dog not found." });
      return;
    }

    assertPhotoUploadsConfigured();
    const previousPhoto = dog.photoAsset;
    dog.photoAsset = undefined;
    await dog.save();

    if (previousPhoto) {
      await cleanupCloudinaryPhoto(previousPhoto.publicId);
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
    if (dog.photoAsset) {
      await cleanupCloudinaryPhoto(dog.photoAsset.publicId);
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
      {
        $push: { encounters: encounter },
        $max: { lastSeenAt: encounter.date },
      },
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
