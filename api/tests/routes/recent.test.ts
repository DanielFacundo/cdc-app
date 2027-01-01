import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";
import Dog from "../../src/models/Dog";
import { createTestUser } from "../helpers/auth";

describe("dog sharing and lastSeenAt", () => {
  it("defaults isPublic to false and allows it on create and patch", async () => {
    const { authHeader } = await createTestUser();
    const privateDog = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Private Pal" });

    expect(privateDog.status).toBe(201);
    expect(privateDog.body.isPublic).toBe(false);

    const publicDog = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Public Pal", isPublic: true });

    expect(publicDog.status).toBe(201);
    expect(publicDog.body.isPublic).toBe(true);

    const updatedDog = await request(app)
      .patch(`/dogs/${privateDog.body._id}`)
      .set("Authorization", authHeader)
      .send({ isPublic: true });

    expect(updatedDog.status).toBe(200);
    expect(updatedDog.body.isPublic).toBe(true);
  });

  it("sets lastSeenAt on create with and without encounters", async () => {
    const { authHeader } = await createTestUser();
    const beforeCreate = new Date();
    const noEncounters = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "No Encounters" });
    const afterCreate = new Date();

    expect(noEncounters.status).toBe(201);
    expect(noEncounters.body.encounters).toHaveLength(1);
    expect(new Date(noEncounters.body.lastSeenAt).getTime()).toBeGreaterThanOrEqual(
      beforeCreate.getTime(),
    );
    expect(new Date(noEncounters.body.lastSeenAt).getTime()).toBeLessThanOrEqual(
      afterCreate.getTime(),
    );

    const firstDate = new Date("2024-01-02T03:04:05.000Z");
    const newestDate = new Date("2025-06-07T08:09:10.000Z");
    const withEncounters = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({
        name: "Has Encounters",
        encounters: [{ date: firstDate }, { date: newestDate }],
      });

    expect(withEncounters.status).toBe(201);
    expect(withEncounters.body.lastSeenAt).toBe(newestDate.toISOString());
  });

  it("advances lastSeenAt for newer encounters but not older ones", async () => {
    const { authHeader } = await createTestUser();
    const initialDate = new Date("2024-01-01T00:00:00.000Z");
    const newerDate = new Date("2025-01-01T00:00:00.000Z");
    const olderDate = new Date("2023-01-01T00:00:00.000Z");
    const created = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Buddy", encounters: [{ date: initialDate }] });

    const newer = await request(app)
      .post(`/dogs/${created.body._id}/encounters`)
      .set("Authorization", authHeader)
      .send({ date: newerDate });
    expect(newer.status).toBe(201);
    expect(newer.body.lastSeenAt).toBe(newerDate.toISOString());

    const older = await request(app)
      .post(`/dogs/${created.body._id}/encounters`)
      .set("Authorization", authHeader)
      .send({ date: olderDate });
    expect(older.status).toBe(201);
    expect(older.body.lastSeenAt).toBe(newerDate.toISOString());
  });

  it("recomputes lastSeenAt when encounters are replaced and rejects an empty list", async () => {
    const { authHeader } = await createTestUser();
    const created = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({
        name: "Buddy",
        encounters: [{ date: "2025-01-01T00:00:00.000Z" }],
      });

    const replaced = await request(app)
      .patch(`/dogs/${created.body._id}`)
      .set("Authorization", authHeader)
      .send({
        encounters: [
          { date: "2022-01-01T00:00:00.000Z" },
          { date: "2024-01-01T00:00:00.000Z" },
        ],
      });
    expect(replaced.status).toBe(200);
    expect(replaced.body.lastSeenAt).toBe("2024-01-01T00:00:00.000Z");

    const emptied = await request(app)
      .patch(`/dogs/${created.body._id}`)
      .set("Authorization", authHeader)
      .send({ encounters: [] });
    expect(emptied.status).toBe(400);
    expect((await Dog.findById(created.body._id))?.encounters).toHaveLength(2);
  });

  it("does not allow clients to set lastSeenAt on create or patch", async () => {
    const { authHeader } = await createTestUser();
    const forgedDate = "2099-01-01T00:00:00.000Z";
    const beforeCreate = new Date();
    const created = await request(app)
      .post("/dogs")
      .set("Authorization", authHeader)
      .send({ name: "Buddy", lastSeenAt: forgedDate });
    const afterCreate = new Date();

    expect(created.status).toBe(201);
    expect(new Date(created.body.lastSeenAt).getTime()).toBeLessThan(
      new Date(forgedDate).getTime(),
    );
    expect(new Date(created.body.lastSeenAt).getTime()).toBeGreaterThanOrEqual(
      beforeCreate.getTime(),
    );
    expect(new Date(created.body.lastSeenAt).getTime()).toBeLessThanOrEqual(
      afterCreate.getTime(),
    );

    const patched = await request(app)
      .patch(`/dogs/${created.body._id}`)
      .set("Authorization", authHeader)
      .send({ name: "Max", lastSeenAt: forgedDate });

    expect(patched.status).toBe(200);
    expect(patched.body.lastSeenAt).toBe(created.body.lastSeenAt);
  });
});

describe("GET /dogs/recent", () => {
  it("returns public dogs from multiple users with only public fields", async () => {
    const firstUser = await createTestUser({ name: "Alice Example" });
    const secondUser = await createTestUser({ name: "Bob Barkley" });
    const unnamedUser = await createTestUser({ name: "   " });
    const olderDate = new Date("2024-01-01T00:00:00.000Z");
    const newerDate = new Date("2025-01-01T00:00:00.000Z");

    await Dog.create({
      owner: firstUser.user._id,
      name: "Private Dog",
      isPublic: false,
      encounters: [{ date: newerDate }],
      lastSeenAt: newerDate,
    });
    await Dog.create({
      owner: firstUser.user._id,
      name: "Alice's Dog",
      breedIds: ["collie"],
      notes: "private dog notes",
      isPublic: true,
      lastSeenAt: olderDate,
      encounters: [
        {
          date: olderDate,
          location: "Private park",
          notes: "private encounter notes",
        },
      ],
    });
    await Dog.create({
      owner: secondUser.user._id,
      name: "Bob's Dog",
      notes: "another private note",
      isPublic: true,
      lastSeenAt: newerDate,
      encounters: [
        {
          date: newerDate,
          location: "Hidden location",
          notes: "hidden encounter note",
        },
      ],
    });
    await Dog.create({
      owner: unnamedUser.user._id,
      name: "Unnamed Owner's Dog",
      isPublic: true,
      encounters: [{ date: new Date("2023-01-01T00:00:00.000Z") }],
      lastSeenAt: new Date("2023-01-01T00:00:00.000Z"),
    });

    const response = await request(app)
      .get("/dogs/recent")
      .set("Authorization", firstUser.authHeader);

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(3);
    expect(response.body.items.map((dog: { name: string }) => dog.name)).toEqual([
      "Bob's Dog",
      "Alice's Dog",
      "Unnamed Owner's Dog",
    ]);

    const item = response.body.items[0];
    expect(item.owner).toEqual({ firstName: "Bob" });
    expect(item).toMatchObject({
      name: "Bob's Dog",
      lastSeenAt: newerDate.toISOString(),
      encounterCount: 1,
      breeds: [],
      friendship: {
        level: 1,
        title: "New Friend",
        nextTitle: "Familiar Face",
        encounterCount: 1,
        nextLevelAt: 2,
        progress: 0,
      },
    });
    for (const field of [
      "notes",
      "encounters",
      "breedIds",
      "email",
      "picture",
      "googleId",
    ]) {
      expect(item).not.toHaveProperty(field);
    }
    expect(item.owner).not.toHaveProperty("_id");
    expect(Object.keys(item).sort()).toEqual(
      [
        "_id",
        "breeds",
        "encounterCount",
        "friendship",
        "lastSeenAt",
        "name",
        "owner",
        "photo",
      ].sort(),
    );
    expect(item.photo).toBeNull();
    expect(response.body.items[1].breeds).toEqual([
      { id: "collie", name: "Collie" },
    ]);
    expect(response.body.items[2].owner).toEqual({ firstName: "Someone" });
  });

  it("paginates without gaps or duplicates and ends with a null cursor", async () => {
    const user = await createTestUser({ name: "Taylor Pup" });
    const lastSeenAt = new Date("2025-04-05T06:07:08.000Z");
    const dogs = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        Dog.create({
          owner: user.user._id,
          name: `Dog ${index}`,
          isPublic: true,
          encounters: [{ date: lastSeenAt }],
          lastSeenAt,
        }),
      ),
    );
    const expectedIds = dogs
      .map((dog) => String(dog._id))
      .sort()
      .reverse();

    let cursor: string | null = null;
    const actualIds: string[] = [];
    let pages = 0;
    do {
      const response = await request(app)
        .get("/dogs/recent")
        .set("Authorization", user.authHeader)
        .query({ limit: 2, ...(cursor ? { before: cursor } : {}) });

      expect(response.status).toBe(200);
      actualIds.push(
        ...response.body.items.map((dog: { _id: string }) => dog._id),
      );
      cursor = response.body.nextCursor;
      pages += 1;
      if (pages < 3) {
        expect(cursor).not.toBeNull();
      }
    } while (cursor !== null);

    expect(pages).toBe(3);
    expect(actualIds).toEqual(expectedIds);
    expect(new Set(actualIds).size).toBe(expectedIds.length);
  });

  it("returns 400 for an invalid limit or cursor", async () => {
    const { authHeader } = await createTestUser();
    const invalidLimit = await request(app)
      .get("/dogs/recent")
      .set("Authorization", authHeader)
      .query({ limit: 51 });
    const invalidCursor = await request(app)
      .get("/dogs/recent")
      .set("Authorization", authHeader)
      .query({ before: "not-a-cursor" });

    expect(invalidLimit.status).toBe(400);
    expect(invalidCursor.status).toBe(400);
    expect(invalidCursor.body.issues[0].path).toBe("before");
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/dogs/recent");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Authentication required." });
  });
});
