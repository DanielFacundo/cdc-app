export interface Encounter {
  _id: string;
  date: string;       // ISO string, e.g. "2026-12-10T15:30:00.000Z"
  location?: string;
  notes?: string;
}

export interface Dog {
  _id: string;
  name: string;
  breed?: string;
  notes?: string;
  isPublic: boolean;
  lastSeenAt: string;
  encounters: Encounter[];
  createdAt: string;
  updatedAt: string;
}

export type RecentDog = Pick<Dog, "_id" | "name" | "breed" | "lastSeenAt"> & {
  encounterCount: number;
  owner: { firstName: string };
};

export type RecentDogsPage = {
  items: RecentDog[];
  nextCursor: string | null;
};
