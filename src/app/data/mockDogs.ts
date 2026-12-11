import type { Dog } from "../types/dog";

export const mockDogs: Dog[] = [
  {
    _id: "dog-1",
    name: "Milo",
    breed: "Golden Retriever",
    notes: "Friendly and energetic",
    encounters: [
      {
        _id: "encounter-1",
        date: "2026-12-08T10:15:00.000Z",
        location: "Riverside Park",
        notes: "Played fetch near the north trail",
      },
      {
        _id: "encounter-2",
        date: "2026-12-09T16:30:00.000Z",
        location: "Oak Street Dog Park",
      },
    ],
    createdAt: "2026-12-08T10:15:00.000Z",
    updatedAt: "2026-12-09T16:30:00.000Z",
  },
  {
    _id: "dog-2",
    name: "Luna",
    breed: "Border Collie",
    encounters: [
      {
        _id: "encounter-3",
        date: "2026-12-07T08:45:00.000Z",
        location: "Willow Creek Trail",
        notes: "Very attentive on leash",
      },
    ],
    createdAt: "2026-12-07T08:45:00.000Z",
    updatedAt: "2026-12-07T08:45:00.000Z",
  },
  {
    _id: "dog-3",
    name: "Biscuit",
    breed: "Beagle",
    notes: "Loves sniffing around the garden",
    encounters: [
      {
        _id: "encounter-4",
        date: "2026-12-05T12:00:00.000Z",
        location: "Maplewood Community Garden",
      },
      {
        _id: "encounter-5",
        date: "2026-12-06T09:20:00.000Z",
        location: "Riverside Park",
        notes: "Met several other dogs",
      },
      {
        _id: "encounter-6",
        date: "2026-12-10T07:50:00.000Z",
        location: "Pine Avenue",
      },
    ],
    createdAt: "2026-12-05T12:00:00.000Z",
    updatedAt: "2026-12-10T07:50:00.000Z",
  },
  {
    _id: "dog-4",
    name: "Coco",
    breed: "Poodle",
    encounters: [
      {
        _id: "encounter-7",
        date: "2026-12-04T15:10:00.000Z",
        location: "Cedar Lane",
      },
      {
        _id: "encounter-8",
        date: "2026-12-08T11:40:00.000Z",
        location: "Oak Street Dog Park",
        notes: "Enjoyed the agility course",
      },
    ],
    createdAt: "2026-12-04T15:10:00.000Z",
    updatedAt: "2026-12-08T11:40:00.000Z",
  },
  {
    _id: "dog-5",
    name: "Rocky",
    breed: "Mixed breed",
    notes: "Calm around people",
    encounters: [
      {
        _id: "encounter-9",
        date: "2026-12-02T17:25:00.000Z",
        location: "Hilltop Greenway",
      },
    ],
    createdAt: "2026-12-02T17:25:00.000Z",
    updatedAt: "2026-12-02T17:25:00.000Z",
  },
];
