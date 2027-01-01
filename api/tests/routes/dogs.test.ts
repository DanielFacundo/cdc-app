import mongoose from "mongoose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";
import Dog from "../../src/models/Dog";
import { createTestUser } from "../helpers/auth";

describe("POST /dogs", () => {
  it("creates a dog with an initial encounter when none are provided", async () => {
    const { user, authHeader } = await createTestUser();
    const beforeCreate = Date.now();
    const response = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Biscuit", breedIds: ["pembroke-welsh-corgi"] });
    const afterCreate = Date.now();

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      name: "Biscuit",
      breedIds: ["pembroke-welsh-corgi"],
      breeds: [{ id: "pembroke-welsh-corgi", name: "Pembroke Welsh Corgi" }],
      owner: String(user._id),
    });
    expect(response.body._id).toBeDefined();
    expect(response.body.encounters).toHaveLength(1);
    const encounterDate = Date.parse(response.body.encounters[0].date);
    expect(encounterDate).toBeGreaterThanOrEqual(beforeCreate - 2_000);
    expect(encounterDate).toBeLessThanOrEqual(afterCreate + 2_000);
    expect(response.body.lastSeenAt).toBe(response.body.encounters[0].date);
  });

  it("accepts two breeds and mixed/unknown by itself", async () => {
    const { authHeader } = await createTestUser();
    const mixedBreed = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({
        name: "Biscuit",
        breedIds: ["golden-retriever", "great-pyrenees"],
      });
    const unknownBreed = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Mochi", breedIds: ["mixed-unknown"] });

    expect(mixedBreed.status).toBe(201);
    expect(mixedBreed.body.breeds).toEqual([
      { id: "golden-retriever", name: "Golden Retriever" },
      { id: "great-pyrenees", name: "Great Pyrenees" },
    ]);
    expect(unknownBreed.status).toBe(201);
    expect(unknownBreed.body.breeds).toEqual([
      { id: "mixed-unknown", name: "Mixed / unknown" },
    ]);
  });

  it.each([
    { ids: [], message: "Select at least one breed." },
    {
      ids: ["golden-retriever", "great-pyrenees", "beagle"],
      message: "A dog can have at most two breeds.",
    },
    {
      ids: ["golden-retriever", "golden-retriever"],
      message: "Breed ids must not contain duplicates.",
    },
    { ids: ["unknown-breed"], message: "Unknown breed id: unknown-breed." },
    {
      ids: ["mixed-unknown", "golden-retriever"],
      message: "Mixed / unknown must be selected by itself.",
    },
  ])("rejects breedIds $ids on create and update", async ({ ids, message }) => {
    const { user, authHeader } = await createTestUser();
    const existingDog = await Dog.create({
      name: "Existing Dog",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    const createResponse = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Invalid Dog", breedIds: ids });
    const updateResponse = await request(app)
      .patch(`/dogs/${existingDog._id}`)
      .set("Authorization", authHeader)
      .send({ breedIds: ids });

    for (const response of [createResponse, updateResponse]) {
      expect(response.status).toBe(400);
      expect(
        response.body.issues.map(
          (issue: { message: string }) => issue.message,
        ),
      ).toContain(message);
    }
  });

  it("keeps supplied encounters and includes computed friendship", async () => {
    const { authHeader } = await createTestUser();
    const encounters = Array.from({ length: 7 }, (_, index) => ({
      date: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
    }));
    const response = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Biscuit", encounters });

    expect(response.status).toBe(201);
    expect(response.body.encounters).toHaveLength(7);
    expect(response.body.encounterCount).toBe(7);
    expect(response.body.friendship).toEqual({
      level: 4,
      title: "Pal",
      nextTitle: "Buddy",
      encounterCount: 7,
      nextLevelAt: 10,
      progress: 0,
    });
  });

  it("creates an initial encounter when an empty array is provided", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Biscuit", encounters: [] });

    expect(response.status).toBe(201);
    expect(response.body.encounters).toHaveLength(1);
  });

  it("sets the signed-in user as owner despite an owner in the body", async () => {
    const { user, authHeader } = await createTestUser();
    const otherUser = await createTestUser();

    const response = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Biscuit", owner: String(otherUser.user._id) });

    expect(response.status).toBe(201);
    expect(response.body.owner).toBe(String(user._id));
    const dog = await Dog.findById(response.body._id);
    expect(String(dog?.owner)).toBe(String(user._id));
  });

  it("returns 400 when name is missing", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.issues[0].path).toBe("name");
  });

  it("returns 401 when no token is provided", async () => {
    const response = await request(app).post("/dogs").send({ name: "Biscuit" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Authentication required." });
  });
});

describe("GET /dogs/:id", () => {
  it("returns the dog for a valid id", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      breedIds: ["golden-retriever"],
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    const response = await request(app)
      .get(`/dogs/${dog._id}`)
      .set("Authorization", authHeader);

    expect(response.status).toBe(200);
    expect(response.body._id).toBe(String(dog._id));
    expect(response.body).toMatchObject({
      name: "Buddy",
      breedIds: ["golden-retriever"],
      breeds: [{ id: "golden-retriever", name: "Golden Retriever" }],
      encounterCount: 1,
      friendship: {
        level: 1,
        title: "New Friend",
        encounterCount: 1,
        nextLevelAt: 2,
        progress: 0,
      },
    });
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const { authHeader } = await createTestUser();
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .get(`/dogs/${missingId}`)
      .set("Authorization", authHeader);

    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .get("/dogs/not-an-id")
      .set("Authorization", authHeader);

    expect(response.status).toBe(400);
  });
});

describe("PATCH /dogs/:id", () => {
  it("updates the dog for a valid id without changing its owner", async () => {
    const { user, authHeader } = await createTestUser();
    const otherUser = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      breedIds: ["golden-retriever"],
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    const response = await request(app)
      .patch(`/dogs/${dog._id}`)
      .set("Authorization", authHeader)
      .send({
        name: "Max",
        owner: String(otherUser.user._id),
        breedIds: ["golden-retriever", "great-pyrenees"],
      });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Max");

    const updatedDog = await Dog.findById(dog._id);
    expect(updatedDog?.name).toBe("Max");
    expect(updatedDog?.breedIds).toEqual([
      "golden-retriever",
      "great-pyrenees",
    ]);
    expect(String(updatedDog?.owner)).toBe(String(user._id));
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const { authHeader } = await createTestUser();
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .patch(`/dogs/${missingId}`)
      .set("Authorization", authHeader)
      .send({ name: "Max" });

    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .patch("/dogs/not-an-id")
      .set("Authorization", authHeader)
      .send({ name: "Max" });

    expect(response.status).toBe(400);
  });

  it("returns 400 when no fields are provided", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    const response = await request(app)
      .patch(`/dogs/${dog._id}`)
      .set("Authorization", authHeader)
      .send({});

    expect(response.status).toBe(400);
  });

  it("returns 400 when encounters are replaced with an empty array", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });

    const response = await request(app)
      .patch(`/dogs/${dog._id}`)
      .set("Authorization", authHeader)
      .send({ encounters: [] });

    expect(response.status).toBe(400);
    expect((await Dog.findById(dog._id))?.encounters).toHaveLength(1);
  });
});

describe("DELETE /dogs/:id", () => {
  it("deletes the dog for a valid id", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    const response = await request(app)
      .delete(`/dogs/${dog._id}`)
      .set("Authorization", authHeader);

    expect(response.status).toBe(204);
    const deletedDog = await Dog.findById(dog._id);
    expect(deletedDog).toBeNull();
  });

  it("only deletes the requested dog", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    const otherDog = await Dog.create({
      name: "Max",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    await request(app)
      .delete(`/dogs/${dog._id}`)
      .set("Authorization", authHeader);

    expect(await Dog.findById(otherDog._id)).not.toBeNull();
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const { authHeader } = await createTestUser();
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .delete(`/dogs/${missingId}`)
      .set("Authorization", authHeader);

    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .delete("/dogs/not-an-id")
      .set("Authorization", authHeader);

    expect(response.status).toBe(400);
  });
});

describe("POST /dogs/:id/encounters", () => {
  const encounterData = {
    date: new Date().toISOString(),
    location: "Park",
  };

  it("adds an encounter to the dog", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: user._id,
      encounters: [{ date: new Date(), location: "Trail" }],
      lastSeenAt: new Date(),
    });
    const response = await request(app)
      .post(`/dogs/${dog._id}/encounters`)
      .set("Authorization", authHeader)
      .send(encounterData);

    expect(response.status).toBe(201);
    expect(response.body.encounters).toHaveLength(2);
    expect(response.body.encounters[1].location).toBe("Park");
  });

  it("appends to existing encounters", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: user._id,
      lastSeenAt: new Date(),
      encounters: [{ date: new Date(), location: "Trail" }],
    });
    const response = await request(app)
      .post(`/dogs/${dog._id}/encounters`)
      .set("Authorization", authHeader)
      .send(encounterData);

    expect(response.status).toBe(201);
    expect(response.body.encounters).toHaveLength(2);
    expect(response.body.encounters[0].location).toBe("Trail");
    expect(response.body.encounters[1].location).toBe("Park");
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const { authHeader } = await createTestUser();
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .post(`/dogs/${missingId}/encounters`)
      .set("Authorization", authHeader)
      .send(encounterData);

    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .post("/dogs/not-an-id/encounters")
      .set("Authorization", authHeader)
      .send(encounterData);

    expect(response.status).toBe(400);
  });

  it("returns 400 for an invalid date", async () => {
    const { user, authHeader } = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    const response = await request(app)
      .post(`/dogs/${dog._id}/encounters`)
      .set("Authorization", authHeader)
      .send({ date: "2026-12-12" });

    expect(response.status).toBe(400);
  });
});

describe("GET /dogs", () => {
  it("returns only dogs belonging to the signed-in user", async () => {
    const { user, authHeader } = await createTestUser();
    const otherUser = await createTestUser();
    await Dog.create({
      name: "Buddy",
      owner: user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });
    await Dog.create({
      name: "Max",
      owner: otherUser.user._id,
      encounters: [{ date: new Date() }],
      lastSeenAt: new Date(),
    });

    const response = await request(app)
      .get("/dogs")
      .set("Authorization", authHeader);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe("Buddy");
    expect(response.body[0].owner).toBe(String(user._id));
  });

  it("returns an empty list when the user has no dogs", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .get("/dogs")
      .set("Authorization", authHeader);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("returns 401 when no token is provided", async () => {
    const response = await request(app).get("/dogs");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Authentication required." });
  });
});

describe("dog ownership", () => {
  it("returns 404 for every operation on another user's dog without changing it", async () => {
    const owner = await createTestUser();
    const otherUser = await createTestUser();
    const dog = await Dog.create({
      name: "Buddy",
      owner: owner.user._id,
      lastSeenAt: new Date(),
      encounters: [{ date: new Date(), location: "Trail" }],
    });
    const otherAuth = { Authorization: otherUser.authHeader };

    const getResponse = await request(app)
      .get(`/dogs/${dog._id}`)
      .set(otherAuth);
    const patchResponse = await request(app)
      .patch(`/dogs/${dog._id}`)
      .set(otherAuth)
      .send({ name: "Changed" });
    const deleteResponse = await request(app)
      .delete(`/dogs/${dog._id}`)
      .set(otherAuth);
    const encounterResponse = await request(app)
      .post(`/dogs/${dog._id}/encounters`)
      .set(otherAuth)
      .send({ date: new Date().toISOString(), location: "Other park" });

    for (const response of [
      getResponse,
      patchResponse,
      deleteResponse,
      encounterResponse,
    ]) {
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: "Dog not found." });
    }

    const unchangedDog = await Dog.findById(dog._id);
    expect(unchangedDog).not.toBeNull();
    expect(unchangedDog?.name).toBe("Buddy");
    expect(unchangedDog?.encounters).toHaveLength(1);
    expect(String(unchangedDog?.owner)).toBe(String(owner.user._id));
  });
});
