import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
} from "react";
import type { Dog, Encounter } from "../app/types/dog";
import { mockDogs } from "../app/data/mockDogs";

type DogsContextValue = {
  dogs: Dog[];
  addDog: (dog: Dog) => void;
  updateDog: (
    dogId: string,
    updates: Partial<Omit<Dog, "_id">>,
  ) => void;
  deleteDog: (dogId: string) => void;
  addEncounter: (dogId: string, encounter: Encounter) => void;
};

const DogsContext = createContext<DogsContextValue | undefined>(undefined);

export function DogsProvider({ children }: PropsWithChildren) {
  const [dogs, setDogs] = useState<Dog[]>(mockDogs);

  const addDog = (dog: Dog) => {
    setDogs((currentDogs) => [...currentDogs, dog]);
  };

  const updateDog = (
    dogId: string,
    updates: Partial<Omit<Dog, "_id">>,
  ) => {
    setDogs((currentDogs) =>
      currentDogs.map((dog) =>
        dog._id === dogId ? { ...dog, ...updates, _id: dog._id } : dog,
      ),
    );
  };

  const deleteDog = (dogId: string) => {
    setDogs((currentDogs) =>
      currentDogs.filter((dog) => dog._id !== dogId),
    );
  };

  const addEncounter = (dogId: string, encounter: Encounter) => {
    setDogs((currentDogs) =>
      currentDogs.map((dog) =>
        dog._id === dogId
          ? { ...dog, encounters: [...dog.encounters, encounter] }
          : dog,
      ),
    );
  };

  return (
    <DogsContext.Provider
      value={{ dogs, addDog, updateDog, deleteDog, addEncounter }}
    >
      {children}
    </DogsContext.Provider>
  );
}

export function useDogs() {
  const context = useContext(DogsContext);
  if (context === undefined) {
    throw new Error("useDogs must be used within a DogsProvider");
  }
  return context;
}
