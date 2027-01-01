export interface Encounter {
  _id: string;
  date: string;       // ISO string, e.g. "2026-12-10T15:30:00.000Z"
  location?: string;
  notes?: string;
}

export interface Friendship {
  level: number;
  title: string;
  nextTitle: string | null;
  encounterCount: number;
  nextLevelAt: number | null;
  progress: number;
}

export interface Dog {
  _id: string;
  name: string;
  breedIds: string[];
  breeds: { id: string; name: string }[];
  notes?: string;
  encounterCount: number;
  friendship: Friendship;
  isPublic: boolean;
  lastSeenAt: string;
  encounters: Encounter[];
  createdAt: string;
  updatedAt: string;
}

export type RecentDog = Pick<Dog, "_id" | "name" | "lastSeenAt" | "breeds"> & {
  encounterCount: number;
  owner: { firstName: string };
};

export type RecentDogsPage = {
  items: RecentDog[];
  nextCursor: string | null;
};

export type UserStats = {
  encounters: number;
  dogs: number;
  breeds: number;
  nextMilestone: { target: number; remaining: number };
};
