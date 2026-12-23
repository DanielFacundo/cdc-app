import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";
import { createTestUser } from "../helpers/auth";

function encounters(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    date: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
  }));
}

describe("GET /me/stats", () => {
  it("returns encounter, dog, distinct breed, and milestone totals for the user", async () => {
    const user = await createTestUser();
    const otherUser = await createTestUser();

    await request(app)
      .post("/dogs")
      .set("Authorization", user.authHeader)
      .send({
        name: "Biscuit",
        breedIds: ["golden-retriever", "great-pyrenees"],
        encounters: encounters(3),
      });
    await request(app)
      .post("/dogs")
      .set("Authorization", user.authHeader)
      .send({
        name: "Mochi",
        breedIds: ["golden-retriever"],
        encounters: encounters(2),
      });
    await request(app)
      .post("/dogs")
      .set("Authorization", user.authHeader)
      .send({
        name: "Pip",
        breedIds: ["mixed-unknown"],
        encounters: encounters(1),
      });
    await request(app)
      .post("/dogs")
      .set("Authorization", otherUser.authHeader)
      .send({
        name: "Other user's dog",
        breedIds: ["labrador-retriever"],
        encounters: encounters(20),
      });

    const response = await request(app)
      .get("/me/stats")
      .set("Authorization", user.authHeader);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      encounters: 6,
      dogs: 3,
      breeds: 2,
      nextMilestone: { target: 10, remaining: 4 },
    });
  });

  it("returns zero totals and the first milestone for a user with no dogs", async () => {
    const user = await createTestUser();
    const response = await request(app)
      .get("/me/stats")
      .set("Authorization", user.authHeader);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      encounters: 0,
      dogs: 0,
      breeds: 0,
      nextMilestone: { target: 1, remaining: 1 },
    });
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/me/stats");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Authentication required." });
  });
});
