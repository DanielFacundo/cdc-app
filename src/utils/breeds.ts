export type BreedName = {
  name: string;
};

export function formatBreeds(breeds: BreedName[]) {
  return breeds.length > 0
    ? breeds.map((breed) => breed.name).join(" × ")
    : "Breed not specified";
}
