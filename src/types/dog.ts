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
  encounters: Encounter[];
  createdAt: string;
  updatedAt: string;
}
