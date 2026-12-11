import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import type { Dog } from "../types/dog";
import {
  addEncounter as addEncounterRequest,
  createDog,
  deleteDog as deleteDogRequest,
  getDogs,
  updateDog as updateDogRequest,
  type CreateDogInput,
  type NewEncounter,
  type UpdateDogInput,
} from "../lib/api";

type DogsContextValue = {
  dogs: Dog[];
  loading: boolean;
  error: string | null;
  addDog: (dog: CreateDogInput) => Promise<void>;
  updateDog: (dogId: string, updates: UpdateDogInput) => Promise<void>;
  deleteDog: (dogId: string) => Promise<void>;
  addEncounter: (dogId: string, encounter: NewEncounter) => Promise<void>;
};

const DogsContext = createContext<DogsContextValue | undefined>(undefined);

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "An unexpected API error occurred.";
}

export function DogsProvider({ children }: PropsWithChildren) {
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const dataVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const requestVersion = dataVersion.current;

    getDogs()
      .then((loadedDogs) => {
        if (active && dataVersion.current === requestVersion) {
          setDogs(loadedDogs);
        }
      })
      .catch((loadError: unknown) => {
        if (active && dataVersion.current === requestVersion) {
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const runAction = async <T,>(
    request: () => Promise<T>,
    updateState: (result: T) => void,
  ) => {
    setError(null);
    try {
      const result = await request();
      dataVersion.current += 1;
      updateState(result);
      setError(null);
    } catch (actionError) {
      setError(getErrorMessage(actionError));
      throw actionError;
    }
  };

  const addDog = async (dog: CreateDogInput) => {
    await runAction(() => createDog(dog), (savedDog) => {
      setDogs((currentDogs) => [...currentDogs, savedDog]);
    });
  };

  const updateDog = async (dogId: string, updates: UpdateDogInput) => {
    await runAction(
      () => updateDogRequest(dogId, updates),
      (updatedDog) => {
        setDogs((currentDogs) =>
          currentDogs.map((dog) =>
            dog._id === dogId ? updatedDog : dog,
          ),
        );
      },
    );
  };

  const deleteDog = async (dogId: string) => {
    await runAction(
      () => deleteDogRequest(dogId),
      () => {
        setDogs((currentDogs) =>
          currentDogs.filter((dog) => dog._id !== dogId),
        );
      },
    );
  };

  const addEncounter = async (dogId: string, encounter: NewEncounter) => {
    await runAction(
      () => addEncounterRequest(dogId, encounter),
      (updatedDog) => {
        setDogs((currentDogs) =>
          currentDogs.map((dog) =>
            dog._id === dogId ? updatedDog : dog,
          ),
        );
      },
    );
  };

  return (
    <DogsContext.Provider
      value={{
        dogs,
        loading,
        error,
        addDog,
        updateDog,
        deleteDog,
        addEncounter,
      }}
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
