// Keep this array sorted by ascending threshold; getFriendship relies on that order.
const friendshipLevels = [
  { level: 1, title: "New Friend", threshold: 1 },
  { level: 2, title: "Familiar Face", threshold: 2 },
  { level: 3, title: "Acquaintance", threshold: 4 },
  { level: 4, title: "Pal", threshold: 7 },
  { level: 5, title: "Buddy", threshold: 10 },
  { level: 6, title: "Good Buddy", threshold: 15 },
  { level: 7, title: "Close Friend", threshold: 20 },
  { level: 8, title: "Best Bud", threshold: 35 },
  { level: 9, title: "Soulmate", threshold: 50 },
  { level: 10, title: "Family", threshold: 100 },
] as const;

export type Friendship = {
  level: (typeof friendshipLevels)[number]["level"];
  title: (typeof friendshipLevels)[number]["title"];
  nextTitle: (typeof friendshipLevels)[number]["title"] | null;
  encounterCount: number;
  nextLevelAt: number | null;
  progress: number;
};

export function getFriendship(encounterCount: number): Friendship {
  const levelIndex = friendshipLevels.reduce(
    (currentIndex, level, index) =>
      encounterCount >= level.threshold ? index : currentIndex,
    0,
  );
  const currentLevel = friendshipLevels[levelIndex];
  const nextLevel = friendshipLevels[levelIndex + 1];
  const progress = nextLevel
    ? Math.max(
        0,
        Math.min(
          1,
          (encounterCount - currentLevel.threshold) /
            (nextLevel.threshold - currentLevel.threshold),
        ),
      )
    : 1;

  return {
    level: currentLevel.level,
    title: currentLevel.title,
    nextTitle: nextLevel?.title ?? null,
    encounterCount,
    nextLevelAt: nextLevel?.threshold ?? null,
    progress,
  };
}
