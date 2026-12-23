import { describe, expect, it } from "vitest";
import { getNextMilestone } from "../../src/domain/milestones";

describe("getNextMilestone", () => {
  it.each([
    [0, 1, 1],
    [1, 3, 2],
    [2, 3, 1],
    [3, 5, 2],
    [9, 10, 1],
    [10, 15, 5],
    [74, 75, 1],
    [500, 750, 250],
    [749, 750, 1],
    [750, 1000, 250],
    [999, 1000, 1],
    [1000, 1500, 500],
    [1001, 1500, 499],
    [1500, 2000, 500],
    [1600, 2000, 400],
  ])(
    "returns the next target after %i encounters",
    (total, target, remaining) => {
      expect(getNextMilestone(total)).toEqual({ target, remaining });
    },
  );
});
