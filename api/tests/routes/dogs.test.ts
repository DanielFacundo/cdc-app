import mongoose from "mongoose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";
import Dog from "../../src/models/Dog";

describe("POST /dogs", () => {
  it("creates a dog", async () => {
    const response = await request(app)
      .post("/dogs")
      .send({ name: "Biscuit", breed: "Corgi" });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ name: "Biscuit", breed: "Corgi" });
    expect(response.body._id).toBeDefined();
  });

  it("returns 400 when name is missing", async () => {
    const response = await request(app).post("/dogs").send({});

    expect(response.status).toBe(400);
    expect(response.body.issues[0].path).toBe("name");
  });
});

describe("GET /dogs/:id", () => {
  it("returns the dog for a valid id", async () => {
    const dog = await Dog.create({ name: "Buddy", breed: "Golden Retriever" });
    const response = await request(app).get(`/dogs/${dog._id}`);
    expect(response.status).toBe(200);
    expect(response.body._id).toBe(String(dog._id));
    expect(response.body).toMatchObject({
      name: "Buddy",
      breed: "Golden Retriever",
    });
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app).get(`/dogs/${missingId}`);
    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const response = await request(app).get("/dogs/not-an-id");
    expect(response.status).toBe(400);
  });
});

describe("PATCH /dogs/:id", () => {
  it("updates the dog for a valid id", async () => {
    const dog = await Dog.create({ name: "Buddy", breed: "Golden Retriever" });
    const response = await request(app)
      .patch(`/dogs/${dog._id}`)
      .send({ name: "Max" });
    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Max");

    const updatedDog = await Dog.findById(dog._id);
    expect(updatedDog?.name).toBe("Max");
    expect(updatedDog?.breed).toBe("Golden Retriever");
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .patch(`/dogs/${missingId}`)
      .send({ name: "Max" });
    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const response = await request(app)
      .patch("/dogs/not-an-id")
      .send({ name: "Max" });
    expect(response.status).toBe(400);
  });

  it("returns 400 when no fields are provided", async () => {
    const dog = await Dog.create({ name: "Buddy" });
    const response = await request(app).patch(`/dogs/${dog._id}`).send({});
    expect(response.status).toBe(400);
  });
});

describe("DELETE /dogs/:id", () => {
  it("deletes the dog for a valid id", async () => {
    const dog = await Dog.create({ name: "Buddy" });
    const response = await request(app).delete(`/dogs/${dog._id}`);
    expect(response.status).toBe(204);
    const deletedDog = await Dog.findById(dog._id);
    expect(deletedDog).toBeNull();
  });

  it("only deletes the requested dog", async () => {
    const dog = await Dog.create({ name: "Buddy" });
    const otherDog = await Dog.create({ name: "Max" });
    await request(app).delete(`/dogs/${dog._id}`);
    expect(await Dog.findById(otherDog._id)).not.toBeNull();
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app).delete(`/dogs/${missingId}`);
    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const response = await request(app).delete("/dogs/not-an-id");
    expect(response.status).toBe(400);
  });
});

describe("POST /dogs/:id/encounters", () => {
  const encounterData = {
    date: new Date().toISOString(),
    location: "Park",
  };

  it("adds an encounter to the dog", async () => {
    const dog = await Dog.create({ name: "Buddy" });
    const response = await request(app)
      .post(`/dogs/${dog._id}/encounters`)
      .send(encounterData);
    expect(response.status).toBe(201);
    expect(response.body.encounters).toHaveLength(1);
    expect(response.body.encounters[0].location).toBe("Park");
  });

  it("appends to existing encounters", async () => {
    const dog = await Dog.create({
      name: "Buddy",
      encounters: [{ date: new Date(), location: "Trail" }],
    });
    const response = await request(app)
      .post(`/dogs/${dog._id}/encounters`)
      .send(encounterData);
    expect(response.status).toBe(201);
    expect(response.body.encounters).toHaveLength(2);
    expect(response.body.encounters[0].location).toBe("Trail");
    expect(response.body.encounters[1].location).toBe("Park");
  });

  it("returns 404 for a dog that doesn't exist", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .post(`/dogs/${missingId}/encounters`)
      .send(encounterData);
    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const response = await request(app)
      .post("/dogs/not-an-id/encounters")
      .send(encounterData);
    expect(response.status).toBe(400);
  });

  it("returns 400 for an invalid date", async () => {
    const dog = await Dog.create({ name: "Buddy" });
    const response = await request(app)
      .post(`/dogs/${dog._id}/encounters`)
      .send({ date: "2026-12-12" });
    expect(response.status).toBe(400);
  });
});

describe("GET /dogs", () => {
  it("returns a list of dogs", async () => {
    await Dog.create({ name: "Buddy" });
    await Dog.create({ name: "Max" });
    const response = await request(app).get("/dogs");
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body.map((dog: { name: string }) => dog.name)).toEqual(
      expect.arrayContaining(["Buddy", "Max"]),
    );
  });

  it("returns an empty list when there are no dogs", async () => {
    const response = await request(app).get("/dogs");
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});
