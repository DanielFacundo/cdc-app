import { describe, expect, it } from "vitest";
import { getFriendship } from "../../src/domain/friendship";

describe("getFriendship", () => {
  it.each([
    [0, 1, "New Friend", 2, 0],
    [1, 1, "New Friend", 2, 0],
    [2, 2, "Familiar Face", 4, 0],
    [3, 2, "Familiar Face", 4, 0.5],
    [4, 3, "Acquaintance", 7, 0],
    [6, 3, "Acquaintance", 7, 2 / 3],
    [7, 4, "Pal", 10, 0],
    [9, 4, "Pal", 10, 2 / 3],
    [10, 5, "Buddy", 15, 0],
    [14, 5, "Buddy", 15, 0.8],
    [15, 6, "Good Buddy", 20, 0],
    [20, 7, "Close Friend", 35, 0],
    [34, 7, "Close Friend", 35, 14 / 15],
    [35, 8, "Best Bud", 50, 0],
    [49, 8, "Best Bud", 50, 14 / 15],
    [50, 9, "Soulmate", 100, 0],
    [99, 9, "Soulmate", 100, 0.98],
    [100, 10, "Family", null, 1],
    [150, 10, "Family", null, 1],
  ])(
    "returns the friendship level and progress for %i encounters",
    (encounterCount, level, title, nextLevelAt, progress) => {
      const friendship = getFriendship(encounterCount);

      expect(friendship.level).toBe(level);
      expect(friendship.title).toBe(title);
      expect(friendship.encounterCount).toBe(encounterCount);
      expect(friendship.nextLevelAt).toBe(nextLevelAt);
      expect(friendship.progress).toBeCloseTo(progress);
    },
  );
});
