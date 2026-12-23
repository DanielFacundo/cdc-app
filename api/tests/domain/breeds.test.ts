import { describe, expect, it } from "vitest";
import {
  BREEDS,
  COLLECTIBLE_BREED_IDS,
  getBreed,
  isValidBreedId,
  MIXED_UNKNOWN,
} from "../../src/domain/breeds";

describe("breed catalog", () => {
  it("uses unique kebab-case ids and unique names", () => {
    const ids = BREEDS.map((breed) => breed.id);
    const names = BREEDS.map((breed) => breed.name);

    expect(ids.every((id) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))).toBe(
      true,
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(names.every((name) => name.trim().length > 0)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });

  it("uses only the supported collectible groups and includes at least 100 breeds", () => {
    const groups = new Set([
      "Sporting",
      "Hound",
      "Working",
      "Terrier",
      "Toy",
      "Non-Sporting",
      "Herding",
    ]);

    expect(BREEDS.length).toBeGreaterThanOrEqual(100);
    expect(BREEDS.every((breed) => groups.has(breed.group))).toBe(true);
    expect([...COLLECTIBLE_BREED_IDS]).toHaveLength(BREEDS.length);
  });

  it("keeps mixed/unknown selectable but outside the collectible list", () => {
    expect(BREEDS).not.toContainEqual(MIXED_UNKNOWN);
    expect(COLLECTIBLE_BREED_IDS.has(MIXED_UNKNOWN.id)).toBe(false);
    expect(isValidBreedId(MIXED_UNKNOWN.id)).toBe(true);
    expect(getBreed(MIXED_UNKNOWN.id)).toEqual(MIXED_UNKNOWN);
    expect(isValidBreedId("not-a-breed")).toBe(false);
    expect(getBreed("not-a-breed")).toBeUndefined();
  });
});
