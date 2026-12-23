export type BreedGroup =
  | "Sporting"
  | "Hound"
  | "Working"
  | "Terrier"
  | "Toy"
  | "Non-Sporting"
  | "Herding";

export const BREEDS = [
  { id: "american-water-spaniel", name: "American Water Spaniel", group: "Sporting" },
  { id: "brittany", name: "Brittany", group: "Sporting" },
  { id: "chesapeake-bay-retriever", name: "Chesapeake Bay Retriever", group: "Sporting" },
  { id: "cocker-spaniel", name: "Cocker Spaniel", group: "Sporting" },
  { id: "english-cocker-spaniel", name: "English Cocker Spaniel", group: "Sporting" },
  { id: "english-springer-spaniel", name: "English Springer Spaniel", group: "Sporting" },
  { id: "flat-coated-retriever", name: "Flat-Coated Retriever", group: "Sporting" },
  { id: "german-shorthaired-pointer", name: "German Shorthaired Pointer", group: "Sporting" },
  { id: "german-wirehaired-pointer", name: "German Wirehaired Pointer", group: "Sporting" },
  { id: "golden-retriever", name: "Golden Retriever", group: "Sporting" },
  { id: "gordon-setter", name: "Gordon Setter", group: "Sporting" },
  { id: "irish-setter", name: "Irish Setter", group: "Sporting" },
  { id: "labrador-retriever", name: "Labrador Retriever", group: "Sporting" },
  { id: "nova-scotia-duck-tolling-retriever", name: "Nova Scotia Duck Tolling Retriever", group: "Sporting" },
  { id: "pointer", name: "Pointer", group: "Sporting" },
  { id: "vizsla", name: "Vizsla", group: "Sporting" },
  { id: "weimaraner", name: "Weimaraner", group: "Sporting" },
  { id: "welsh-springer-spaniel", name: "Welsh Springer Spaniel", group: "Sporting" },
  { id: "wirehaired-pointing-griffon", name: "Wirehaired Pointing Griffon", group: "Sporting" },
  { id: "american-foxhound", name: "American Foxhound", group: "Hound" },
  { id: "basset-hound", name: "Basset Hound", group: "Hound" },
  { id: "basenji", name: "Basenji", group: "Hound" },
  { id: "beagle", name: "Beagle", group: "Hound" },
  { id: "black-and-tan-coonhound", name: "Black and Tan Coonhound", group: "Hound" },
  { id: "bloodhound", name: "Bloodhound", group: "Hound" },
  { id: "bluetick-coonhound", name: "Bluetick Coonhound", group: "Hound" },
  { id: "borzoi", name: "Borzoi", group: "Hound" },
  { id: "dachshund", name: "Dachshund", group: "Hound" },
  { id: "english-foxhound", name: "English Foxhound", group: "Hound" },
  { id: "greyhound", name: "Greyhound", group: "Hound" },
  { id: "harrier", name: "Harrier", group: "Hound" },
  { id: "ibizan-hound", name: "Ibizan Hound", group: "Hound" },
  { id: "irish-wolfhound", name: "Irish Wolfhound", group: "Hound" },
  { id: "norwegian-elkhound", name: "Norwegian Elkhound", group: "Hound" },
  { id: "plott-hound", name: "Plott Hound", group: "Hound" },
  { id: "rhodesian-ridgeback", name: "Rhodesian Ridgeback", group: "Hound" },
  { id: "saluki", name: "Saluki", group: "Hound" },
  { id: "treeing-walker-coonhound", name: "Treeing Walker Coonhound", group: "Hound" },
  { id: "whippet", name: "Whippet", group: "Hound" },
  { id: "akita", name: "Akita", group: "Working" },
  { id: "alaskan-malamute", name: "Alaskan Malamute", group: "Working" },
  { id: "american-bulldog", name: "American Bulldog", group: "Working" },
  { id: "anatolian-shepherd-dog", name: "Anatolian Shepherd Dog", group: "Working" },
  { id: "bernese-mountain-dog", name: "Bernese Mountain Dog", group: "Working" },
  { id: "boxer", name: "Boxer", group: "Working" },
  { id: "bullmastiff", name: "Bullmastiff", group: "Working" },
  { id: "cane-corso", name: "Cane Corso", group: "Working" },
  { id: "doberman-pinscher", name: "Doberman Pinscher", group: "Working" },
  { id: "giant-schnauzer", name: "Giant Schnauzer", group: "Working" },
  { id: "great-dane", name: "Great Dane", group: "Working" },
  { id: "great-pyrenees", name: "Great Pyrenees", group: "Working" },
  { id: "greater-swiss-mountain-dog", name: "Greater Swiss Mountain Dog", group: "Working" },
  { id: "mastiff", name: "Mastiff", group: "Working" },
  { id: "newfoundland", name: "Newfoundland", group: "Working" },
  { id: "portuguese-water-dog", name: "Portuguese Water Dog", group: "Working" },
  { id: "rottweiler", name: "Rottweiler", group: "Working" },
  { id: "saint-bernard", name: "Saint Bernard", group: "Working" },
  { id: "samoyed", name: "Samoyed", group: "Working" },
  { id: "siberian-husky", name: "Siberian Husky", group: "Working" },
  { id: "standard-schnauzer", name: "Standard Schnauzer", group: "Working" },
  { id: "tibetan-mastiff", name: "Tibetan Mastiff", group: "Working" },
  { id: "airedale-terrier", name: "Airedale Terrier", group: "Terrier" },
  { id: "american-pit-bull-terrier", name: "American Pit Bull Terrier", group: "Terrier" },
  { id: "american-staffordshire-terrier", name: "American Staffordshire Terrier", group: "Terrier" },
  { id: "australian-terrier", name: "Australian Terrier", group: "Terrier" },
  { id: "border-terrier", name: "Border Terrier", group: "Terrier" },
  { id: "bull-terrier", name: "Bull Terrier", group: "Terrier" },
  { id: "cairn-terrier", name: "Cairn Terrier", group: "Terrier" },
  { id: "jack-russell-terrier", name: "Jack Russell Terrier", group: "Terrier" },
  { id: "kerry-blue-terrier", name: "Kerry Blue Terrier", group: "Terrier" },
  { id: "miniature-schnauzer", name: "Miniature Schnauzer", group: "Terrier" },
  { id: "norfolk-terrier", name: "Norfolk Terrier", group: "Terrier" },
  { id: "norwich-terrier", name: "Norwich Terrier", group: "Terrier" },
  { id: "rat-terrier", name: "Rat Terrier", group: "Terrier" },
  { id: "scottish-terrier", name: "Scottish Terrier", group: "Terrier" },
  { id: "staffordshire-bull-terrier", name: "Staffordshire Bull Terrier", group: "Terrier" },
  { id: "west-highland-white-terrier", name: "West Highland White Terrier", group: "Terrier" },
  { id: "wire-fox-terrier", name: "Wire Fox Terrier", group: "Terrier" },
  { id: "yorkshire-terrier", name: "Yorkshire Terrier", group: "Terrier" },
  { id: "affenpinscher", name: "Affenpinscher", group: "Toy" },
  { id: "brussels-griffon", name: "Brussels Griffon", group: "Toy" },
  { id: "cavalier-king-charles-spaniel", name: "Cavalier King Charles Spaniel", group: "Toy" },
  { id: "chihuahua", name: "Chihuahua", group: "Toy" },
  { id: "chinese-crested", name: "Chinese Crested", group: "Toy" },
  { id: "havanese", name: "Havanese", group: "Toy" },
  { id: "italian-greyhound", name: "Italian Greyhound", group: "Toy" },
  { id: "japanese-chin", name: "Japanese Chin", group: "Toy" },
  { id: "maltese", name: "Maltese", group: "Toy" },
  { id: "miniature-pinscher", name: "Miniature Pinscher", group: "Toy" },
  { id: "papillon", name: "Papillon", group: "Toy" },
  { id: "pekingese", name: "Pekingese", group: "Toy" },
  { id: "pomeranian", name: "Pomeranian", group: "Toy" },
  { id: "poodle-toy", name: "Poodle (Toy)", group: "Toy" },
  { id: "pug", name: "Pug", group: "Toy" },
  { id: "shih-tzu", name: "Shih Tzu", group: "Toy" },
  { id: "american-eskimo-dog", name: "American Eskimo Dog", group: "Non-Sporting" },
  { id: "bichon-frise", name: "Bichon Frise", group: "Non-Sporting" },
  { id: "boston-terrier", name: "Boston Terrier", group: "Non-Sporting" },
  { id: "bulldog", name: "Bulldog", group: "Non-Sporting" },
  { id: "chinese-shar-pei", name: "Chinese Shar-Pei", group: "Non-Sporting" },
  { id: "chow-chow", name: "Chow Chow", group: "Non-Sporting" },
  { id: "coton-de-tulear", name: "Coton de Tulear", group: "Non-Sporting" },
  { id: "dalmatian", name: "Dalmatian", group: "Non-Sporting" },
  { id: "french-bulldog", name: "French Bulldog", group: "Non-Sporting" },
  { id: "keeshond", name: "Keeshond", group: "Non-Sporting" },
  { id: "lhasa-apso", name: "Lhasa Apso", group: "Non-Sporting" },
  { id: "poodle-miniature", name: "Poodle (Miniature)", group: "Non-Sporting" },
  { id: "poodle-standard", name: "Poodle (Standard)", group: "Non-Sporting" },
  { id: "schipperke", name: "Schipperke", group: "Non-Sporting" },
  { id: "shiba-inu", name: "Shiba Inu", group: "Non-Sporting" },
  { id: "tibetan-terrier", name: "Tibetan Terrier", group: "Non-Sporting" },
  { id: "australian-cattle-dog", name: "Australian Cattle Dog", group: "Herding" },
  { id: "australian-kelpie", name: "Australian Kelpie", group: "Herding" },
  { id: "australian-shepherd", name: "Australian Shepherd", group: "Herding" },
  { id: "bearded-collie", name: "Bearded Collie", group: "Herding" },
  { id: "belgian-malinois", name: "Belgian Malinois", group: "Herding" },
  { id: "belgian-sheepdog", name: "Belgian Sheepdog", group: "Herding" },
  { id: "belgian-tervuren", name: "Belgian Tervuren", group: "Herding" },
  { id: "border-collie", name: "Border Collie", group: "Herding" },
  { id: "briard", name: "Briard", group: "Herding" },
  { id: "canaan-dog", name: "Canaan Dog", group: "Herding" },
  { id: "cardigan-welsh-corgi", name: "Cardigan Welsh Corgi", group: "Herding" },
  { id: "collie", name: "Collie", group: "Herding" },
  { id: "finnish-lapphund", name: "Finnish Lapphund", group: "Herding" },
  { id: "german-shepherd-dog", name: "German Shepherd Dog", group: "Herding" },
  { id: "icelandic-sheepdog", name: "Icelandic Sheepdog", group: "Herding" },
  { id: "miniature-american-shepherd", name: "Miniature American Shepherd", group: "Herding" },
  { id: "old-english-sheepdog", name: "Old English Sheepdog", group: "Herding" },
  { id: "pembroke-welsh-corgi", name: "Pembroke Welsh Corgi", group: "Herding" },
  { id: "puli", name: "Puli", group: "Herding" },
  { id: "shetland-sheepdog", name: "Shetland Sheepdog", group: "Herding" },
  { id: "swedish-vallhund", name: "Swedish Vallhund", group: "Herding" },
] as const satisfies readonly {
  id: string;
  name: string;
  group: BreedGroup;
}[];

export type Breed = (typeof BREEDS)[number];

export const MIXED_UNKNOWN = {
  id: "mixed-unknown",
  name: "Mixed / unknown",
  group: "Other",
} as const;

export type BreedOption = Breed | typeof MIXED_UNKNOWN;

export const COLLECTIBLE_BREED_IDS: ReadonlySet<string> = new Set(
  BREEDS.map((breed) => breed.id),
);

const breedsById = new Map<string, BreedOption>(
  [...BREEDS, MIXED_UNKNOWN].map((breed) => [breed.id, breed]),
);

export function isValidBreedId(id: string): id is BreedOption["id"] {
  return breedsById.has(id);
}

export function getBreed(id: string): BreedOption | undefined {
  return breedsById.get(id);
}
