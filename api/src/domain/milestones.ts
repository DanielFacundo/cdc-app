// Keep this list sorted ascending so the first higher milestone is selected.
const encounterMilestones = [
  1, 3, 5, 10, 15, 25, 35, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750,
  1000,
];

export function getNextMilestone(total: number) {
  const nextFixedMilestone = encounterMilestones.find(
    (milestone) => milestone > total,
  );
  const lastFixed = encounterMilestones[encounterMilestones.length - 1];
  const target =
    nextFixedMilestone ??
    lastFixed + (Math.floor((total - lastFixed) / 500) + 1) * 500;

  return { target, remaining: target - total };
}
