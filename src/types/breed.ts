export type BreedGroup =
  | "Sporting"
  | "Hound"
  | "Working"
  | "Terrier"
  | "Toy"
  | "Non-Sporting"
  | "Herding";

export type Breed = {
  id: string;
  name: string;
  group: BreedGroup;
};

export type BreedCatalog = {
  breeds: Breed[];
  mixedUnknown: {
    id: "mixed-unknown";
    name: "Mixed / unknown";
    group: "Other";
  };
};

export type CollectionItem = Breed & {
  discovered: boolean;
  dogCount: number;
  firstMetAt: string | null;
};

export type BreedCollection = {
  total: number;
  discovered: number;
  items: CollectionItem[];
};
