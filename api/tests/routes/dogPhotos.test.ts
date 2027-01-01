import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { deleteCloudinaryPhotoMock } = vi.hoisted(() => ({
  deleteCloudinaryPhotoMock: vi.fn(),
}));

vi.mock("../../src/services/cloudinary", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/services/cloudinary")>();
  return {
    ...actual,
    deleteCloudinaryPhoto: deleteCloudinaryPhotoMock,
  };
});

import app from "../../src/app";
import Dog from "../../src/models/Dog";
import type { PhotoAsset } from "../../src/services/cloudinary";
import { createTestUser } from "../helpers/auth";

type PhotoAction = "signature" | "upload" | "remove";

function photoRequest(
  action: PhotoAction,
  dogId: string,
  authHeader?: string,
  body?: Record<string, unknown>,
) {
  const url = `/dogs/${dogId}/photo`;
  const testRequest =
    action === "signature"
      ? request(app).post(`${url}/signature`)
      : action === "upload"
        ? request(app).put(url)
        : request(app).delete(url);

  if (authHeader) {
    testRequest.set("Authorization", authHeader);
  }
  if (body !== undefined) {
    testRequest.send(body);
  }
  return testRequest;
}

async function createDog(
  owner: mongoose.Types.ObjectId,
  options: { isPublic?: boolean; photoAsset?: PhotoAsset } = {},
) {
  return Dog.create({
    owner,
    name: "Biscuit",
    isPublic: options.isPublic ?? false,
    encounters: [{ date: new Date("2025-01-01T00:00:00.000Z") }],
    lastSeenAt: new Date("2025-01-01T00:00:00.000Z"),
    ...(options.photoAsset ? { photoAsset: options.photoAsset } : {}),
  });
}

function createUploadResponse(dogId: string, publicId?: string, version = 123) {
  const photoPublicId =
    publicId ?? `cdc-app/dogs/${dogId}/${randomUUID()}`;
  const signature = cloudinary.utils.api_sign_request(
    { public_id: photoPublicId, version },
    process.env.CLOUDINARY_API_SECRET!,
  );
  return { publicId: photoPublicId, version, signature };
}

describe("dog photo endpoints", () => {
  beforeEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
    process.env.CLOUDINARY_API_KEY = "test-cloudinary-api-key";
    process.env.CLOUDINARY_API_SECRET = "test-cloudinary-api-secret";
    deleteCloudinaryPhotoMock.mockReset();
    deleteCloudinaryPhotoMock.mockResolvedValue(undefined);
  });

  it("returns signed upload fields for a unique id in the dog's folder", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await createDog(user._id);
    const first = await photoRequest(
      "signature",
      String(dog._id),
      authHeader,
    );
    const second = await photoRequest(
      "signature",
      String(dog._id),
      authHeader,
    );

    expect(first.status).toBe(200);
    expect(first.body.uploadUrl).toBe(
      "https://api.cloudinary.com/v1_1/test-cloud/image/upload",
    );
    expect(first.body.fields).toMatchObject({
      api_key: "test-cloudinary-api-key",
      allowed_formats: "jpg,png,webp",
      transformation: "c_limit,h_1600,w_1600",
    });
    expect(first.body.fields.public_id).toMatch(
      new RegExp(`^cdc-app/dogs/${dog._id}/[^/]+$`),
    );
    expect(first.body.fields.public_id).not.toBe(
      second.body.fields.public_id,
    );
    const { api_key: _apiKey, signature, ...signedFields } =
      first.body.fields;
    expect(signature).toBe(
      cloudinary.utils.api_sign_request(
        signedFields,
        process.env.CLOUDINARY_API_SECRET!,
      ),
    );
    expect(JSON.stringify(first.body)).not.toContain(
      process.env.CLOUDINARY_API_SECRET,
    );
  });

  it.each(["signature", "upload", "remove"] as const)(
    "requires authentication for the %s endpoint",
    async (action) => {
      const { user } = await createTestUser();
      const dog = await createDog(user._id);
      const response = await photoRequest(action, String(dog._id));

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: "Authentication required." });
    },
  );

  it.each(["signature", "upload", "remove"] as const)(
    "does not allow another user to access a dog through the %s endpoint",
    async (action) => {
      const owner = await createTestUser();
      const otherUser = await createTestUser();
      const dog = await createDog(owner.user._id);
      const upload = createUploadResponse(String(dog._id));
      const response = await photoRequest(
        action,
        String(dog._id),
        otherUser.authHeader,
        upload,
      );

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: "Dog not found." });
    },
  );

  it.each(["signature", "upload", "remove"] as const)(
    "returns 503 when Cloudinary is not configured for the %s endpoint",
    async (action) => {
      const { user, authHeader } = await createTestUser();
      const dog = await createDog(user._id);
      const upload = createUploadResponse(String(dog._id));
      process.env.CLOUDINARY_API_SECRET = "";

      const response = await photoRequest(
        action,
        String(dog._id),
        authHeader,
        upload,
      );

      expect(response.status).toBe(503);
      expect(response.body).toEqual({
        error: "Photo uploads are not configured.",
      });
    },
  );

  it("saves a verified photo and returns transformed URLs without its public id", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await createDog(user._id);
    const upload = createUploadResponse(String(dog._id));
    const response = await photoRequest(
      "upload",
      String(dog._id),
      authHeader,
      upload,
    );

    expect(response.status).toBe(200);
    expect(response.body.photo).toEqual({
      thumbnailUrl: expect.stringContaining("/image/upload/"),
      url: expect.stringContaining("/image/upload/"),
    });
    expect(response.body.photo.thumbnailUrl).toContain("c_fill");
    expect(response.body.photo.thumbnailUrl).toContain("g_auto");
    expect(response.body.photo.thumbnailUrl).toContain("w_200");
    expect(response.body.photo.thumbnailUrl).toContain("h_200");
    expect(response.body.photo.thumbnailUrl).toContain("f_auto");
    expect(response.body.photo.thumbnailUrl).toContain("q_auto");
    expect(response.body.photo.url).toContain("c_limit");
    expect(response.body.photo.url).toContain("w_1200");
    expect(response.body.photo.url).toContain("f_auto");
    expect(response.body.photo.url).toContain("q_auto");
    expect(response.body).not.toHaveProperty("photoAsset");
    expect(response.body.photo).not.toHaveProperty("publicId");
    expect(JSON.stringify(response.body)).not.toContain(
      process.env.CLOUDINARY_API_SECRET,
    );
    expect(deleteCloudinaryPhotoMock).not.toHaveBeenCalled();

    const storedDog = await Dog.findById(dog._id);
    expect(storedDog?.photoAsset).toMatchObject({
      publicId: upload.publicId,
      version: upload.version,
    });
    const dogResponse = await request(app)
      .get(`/dogs/${dog._id}`)
      .set("Authorization", authHeader);
    expect(dogResponse.body.photo).toEqual(response.body.photo);
    expect(dogResponse.body).not.toHaveProperty("photoAsset");
  });

  it("rejects a bad signature and a public id under another dog's folder", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await createDog(user._id);
    const otherDog = await createDog(user._id);
    const badSignature = await photoRequest(
      "upload",
      String(dog._id),
      authHeader,
      {
        ...createUploadResponse(String(dog._id)),
        signature: "invalid-signature",
      },
    );
    const otherDogPhoto = await photoRequest(
      "upload",
      String(dog._id),
      authHeader,
      createUploadResponse(String(otherDog._id)),
    );

    expect(badSignature.status).toBe(400);
    expect(otherDogPhoto.status).toBe(400);
    expect(badSignature.body).toEqual({
      error: "Invalid photo upload signature.",
    });
    expect(otherDogPhoto.body).toEqual({
      error: "Invalid photo upload signature.",
    });
    expect((await Dog.findById(dog._id))?.photoAsset).toBeUndefined();
  });

  it("returns null for dogs without a photo and ignores photo input on create and patch", async () => {
    const { user, authHeader } = await createTestUser();
    const photoInput = {
      publicId: "cdc-app/dogs/forged/image",
      version: 123,
    };
    const created = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "No photo", photo: photoInput });
    const updated = await request(app)
      .patch(`/dogs/${created.body._id}`)
      .set("Authorization", authHeader)
      .send({ notes: "Updated notes", photo: photoInput });

    expect(created.status).toBe(201);
    expect(created.body.photo).toBeNull();
    expect(created.body).not.toHaveProperty("photoAsset");
    expect(updated.status).toBe(200);
    expect(updated.body.photo).toBeNull();
    expect(updated.body).not.toHaveProperty("photoAsset");
    expect(
      (await Dog.findOne({ owner: user._id, name: "No photo" }))?.photoAsset,
    ).toBeUndefined();
  });

  it("replaces a photo and cleans up the previous image after saving", async () => {
    const { user, authHeader } = await createTestUser();
    const oldPhoto = {
      publicId: `cdc-app/dogs/placeholder/${randomUUID()}`,
      version: 100,
    };
    const dog = await createDog(user._id, { photoAsset: oldPhoto });
    oldPhoto.publicId = `cdc-app/dogs/${dog._id}/${randomUUID()}`;
    await Dog.updateOne({ _id: dog._id }, { $set: { photoAsset: oldPhoto } });
    const newPhoto = createUploadResponse(String(dog._id));
    deleteCloudinaryPhotoMock.mockImplementationOnce(async (publicId: string) => {
      expect(publicId).toBe(oldPhoto.publicId);
      expect((await Dog.findById(dog._id))?.photoAsset?.publicId).toBe(
        newPhoto.publicId,
      );
    });

    const response = await photoRequest(
      "upload",
      String(dog._id),
      authHeader,
      newPhoto,
    );

    expect(response.status).toBe(200);
    expect(deleteCloudinaryPhotoMock).toHaveBeenCalledTimes(1);
    expect(deleteCloudinaryPhotoMock).toHaveBeenCalledWith(oldPhoto.publicId);
  });

  it("does not delete a replaced version when the public id is unchanged", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await createDog(user._id);
    const firstPhoto = createUploadResponse(String(dog._id));
    await photoRequest("upload", String(dog._id), authHeader, firstPhoto);
    const secondPhoto = createUploadResponse(
      String(dog._id),
      firstPhoto.publicId,
      firstPhoto.version + 1,
    );

    const response = await photoRequest(
      "upload",
      String(dog._id),
      authHeader,
      secondPhoto,
    );

    expect(response.status).toBe(200);
    expect(deleteCloudinaryPhotoMock).not.toHaveBeenCalled();
    expect((await Dog.findById(dog._id))?.photoAsset?.version).toBe(
      secondPhoto.version,
    );
  });

  it("removes a photo and succeeds when no photo is set", async () => {
    const { user, authHeader } = await createTestUser();
    const photo = {
      publicId: `cdc-app/dogs/placeholder/${randomUUID()}`,
      version: 123,
    };
    const dog = await createDog(user._id, {
      photoAsset: {
        ...photo,
        publicId: `cdc-app/dogs/temporary/${randomUUID()}`,
      },
    });
    photo.publicId = `cdc-app/dogs/${dog._id}/${randomUUID()}`;
    await Dog.updateOne({ _id: dog._id }, { $set: { photoAsset: photo } });

    const removed = await photoRequest(
      "remove",
      String(dog._id),
      authHeader,
    );
    const removedAgain = await photoRequest(
      "remove",
      String(dog._id),
      authHeader,
    );

    expect(removed.status).toBe(200);
    expect(removed.body.photo).toBeNull();
    expect(removed.body).not.toHaveProperty("photoAsset");
    expect((await Dog.findById(dog._id))?.photoAsset).toBeUndefined();
    expect(removedAgain.status).toBe(200);
    expect(deleteCloudinaryPhotoMock).toHaveBeenCalledTimes(1);
    expect(deleteCloudinaryPhotoMock).toHaveBeenCalledWith(photo.publicId);
  });

  it("deletes the image after deleting its dog", async () => {
    const { user, authHeader } = await createTestUser();
    const photo = {
      publicId: `cdc-app/dogs/temporary/${randomUUID()}`,
      version: 123,
    };
    const dog = await createDog(user._id, { photoAsset: photo });
    photo.publicId = `cdc-app/dogs/${dog._id}/${randomUUID()}`;
    await Dog.updateOne({ _id: dog._id }, { $set: { photoAsset: photo } });
    deleteCloudinaryPhotoMock.mockImplementationOnce(async (publicId: string) => {
      expect(publicId).toBe(photo.publicId);
      expect(await Dog.findById(dog._id)).toBeNull();
    });

    const response = await request(app)
      .delete(`/dogs/${dog._id}`)
      .set("Authorization", authHeader);

    expect(response.status).toBe(204);
    expect(deleteCloudinaryPhotoMock).toHaveBeenCalledTimes(1);
  });

  it("logs cleanup failures without failing the database update", async () => {
    const { user, authHeader } = await createTestUser();
    const oldPhoto = {
      publicId: `cdc-app/dogs/temporary/${randomUUID()}`,
      version: 100,
    };
    const dog = await createDog(user._id, { photoAsset: oldPhoto });
    oldPhoto.publicId = `cdc-app/dogs/${dog._id}/${randomUUID()}`;
    await Dog.updateOne({ _id: dog._id }, { $set: { photoAsset: oldPhoto } });
    const newPhoto = createUploadResponse(String(dog._id));
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    deleteCloudinaryPhotoMock.mockRejectedValueOnce(
      new Error(process.env.CLOUDINARY_API_SECRET),
    );

    const response = await photoRequest(
      "upload",
      String(dog._id),
      authHeader,
      newPhoto,
    );

    expect(response.status).toBe(200);
    expect(logError).toHaveBeenCalledWith("Cloudinary photo cleanup failed.");
    expect(logError.mock.calls.flat().join(" ")).not.toContain(
      process.env.CLOUDINARY_API_SECRET,
    );
    expect(JSON.stringify(response.body)).not.toContain(
      process.env.CLOUDINARY_API_SECRET,
    );
    logError.mockRestore();
  });

  it("includes transformed photo URLs in the Community feed", async () => {
    const { user, authHeader } = await createTestUser();
    const photo = {
      publicId: `cdc-app/dogs/placeholder/${randomUUID()}`,
      version: 456,
    };
    const dog = await createDog(user._id, {
      isPublic: true,
      photoAsset: photo,
    });
    photo.publicId = `cdc-app/dogs/${dog._id}/${randomUUID()}`;
    await Dog.updateOne({ _id: dog._id }, { $set: { photoAsset: photo } });

    const response = await request(app)
      .get("/dogs/recent")
      .set("Authorization", authHeader);

    expect(response.status).toBe(200);
    expect(response.body.items[0].photo).toMatchObject({
      thumbnailUrl: expect.stringContaining("c_fill"),
      url: expect.stringContaining("c_limit"),
    });
    expect(response.body.items[0]).not.toHaveProperty("photoAsset");
    expect(response.body.items[0].photo).not.toHaveProperty("publicId");
    expect(JSON.stringify(response.body)).not.toContain(
      process.env.CLOUDINARY_API_SECRET,
    );
  });
});
