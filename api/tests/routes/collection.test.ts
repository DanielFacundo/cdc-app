import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";
import { BREEDS } from "../../src/domain/breeds";
import Dog from "../../src/models/Dog";
import { createTestUser } from "../helpers/auth";

describe("GET /me/collection", () => {
  it("counts discovered breeds, dogs, and each breed's earliest encounter", async () => {
    const user = await createTestUser();
    const otherUser = await createTestUser();
    const firstMixDate = new Date("2024-01-02T03:04:05.000Z");
    const secondMixDate = new Date("2025-02-03T04:05:06.000Z");
    const earlierGoldenDate = new Date("2023-03-04T05:06:07.000Z");

    await Dog.create({
      owner: user.user._id,
      name: "Biscuit",
      breedIds: ["golden-retriever", "great-pyrenees"],
      encounters: [{ date: firstMixDate }, { date: secondMixDate }],
      lastSeenAt: secondMixDate,
    });
    await Dog.create({
      owner: user.user._id,
      name: "Mochi",
      breedIds: ["golden-retriever"],
      encounters: [{ date: earlierGoldenDate }],
      lastSeenAt: earlierGoldenDate,
    });
    await Dog.create({
      owner: user.user._id,
      name: "Unknown Mix",
      breedIds: ["mixed-unknown"],
      encounters: [{ date: new Date("2024-06-07T08:09:10.000Z") }],
      lastSeenAt: new Date("2024-06-07T08:09:10.000Z"),
    });
    await Dog.create({
      owner: otherUser.user._id,
      name: "Other user's dog",
      breedIds: ["labrador-retriever"],
      encounters: [{ date: new Date("2022-01-01T00:00:00.000Z") }],
      lastSeenAt: new Date("2022-01-01T00:00:00.000Z"),
    });

    const response = await request(app)
      .get("/me/collection")
      .set("Authorization", user.authHeader);

    const findBreed = (id: string) =>
      response.body.items.find((item: { id: string }) => item.id === id);

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(BREEDS.length);
    expect(response.body.discovered).toBe(2);
    expect(findBreed("golden-retriever")).toMatchObject({
      discovered: true,
      dogCount: 2,
      firstMetAt: earlierGoldenDate.toISOString(),
    });
    expect(findBreed("great-pyrenees")).toMatchObject({
      discovered: true,
      dogCount: 1,
      firstMetAt: firstMixDate.toISOString(),
    });
    expect(findBreed("labrador-retriever")).toMatchObject({
      discovered: false,
      dogCount: 0,
      firstMetAt: null,
    });
    expect(
      response.body.items.some(
        (item: { id: string }) => item.id === "mixed-unknown",
      ),
    ).toBe(false);
  });

  it("returns every breed undiscovered for a user with no dogs", async () => {
    const user = await createTestUser();
    const response = await request(app)
      .get("/me/collection")
      .set("Authorization", user.authHeader);

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(BREEDS.length);
    expect(response.body.discovered).toBe(0);
    expect(response.body.items).toHaveLength(BREEDS.length);
    expect(
      response.body.items.every(
        (item: {
          discovered: boolean;
          dogCount: number;
          firstMetAt: string | null;
        }) =>
          !item.discovered && item.dogCount === 0 && item.firstMetAt === null,
      ),
    ).toBe(true);
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/me/collection");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Authentication required." });
  });
});
