import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";
import { BREEDS, MIXED_UNKNOWN } from "../../src/domain/breeds";
import { createTestUser } from "../helpers/auth";

describe("GET /breeds", () => {
  it("returns the sorted collectible catalog and mixed/unknown separately", async () => {
    const { authHeader } = await createTestUser();
    const response = await request(app)
      .get("/breeds")
      .set("Authorization", authHeader);
    const breeds = response.body.breeds;
    const sortedBreeds = [...breeds].sort(
      (
        first: { group: string; name: string },
        second: { group: string; name: string },
      ) =>
        first.group.localeCompare(second.group) ||
        first.name.localeCompare(second.name),
    );

    expect(response.status).toBe(200);
    expect(response.headers["cache-control"]).toBe("private, max-age=86400");
    expect(breeds).toHaveLength(BREEDS.length);
    expect(breeds).toEqual(sortedBreeds);
    expect(breeds).not.toContainEqual(MIXED_UNKNOWN);
    expect(response.body.mixedUnknown).toEqual(MIXED_UNKNOWN);
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/breeds");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Authentication required." });
  });
});
