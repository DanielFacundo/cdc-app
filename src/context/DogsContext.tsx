import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useAuth } from "./AuthContext";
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

type DogsState = {
  ownerId: string;
  dogs: Dog[];
  error: string | null;
};

const DogsContext = createContext<DogsContextValue | undefined>(undefined);

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "An unexpected API error occurred.";
}

export function DogsProvider({ children }: PropsWithChildren) {
  const [dogsState, setDogsState] = useState<DogsState | null>(null);
  const dataVersion = useRef(0);
  const authVersion = useRef(0);
  const { status, user } = useAuth();
  const userId = status === "signedIn" ? user?._id : undefined;
  const currentDogsState =
    userId && dogsState?.ownerId === userId ? dogsState : null;
  const dogs = currentDogsState?.dogs ?? [];
  const error = currentDogsState?.error ?? null;
  const loading =
    status === "loading" ||
    (status === "signedIn" && (!userId || !currentDogsState));

  useEffect(() => {
    let active = true;
    const currentAuthVersion = ++authVersion.current;
    const requestVersion = dataVersion.current;

    if (status !== "signedIn" || !user) {
      return () => {
        active = false;
      };
    }

    getDogs()
      .then((loadedDogs) => {
        if (
          active &&
          authVersion.current === currentAuthVersion &&
          dataVersion.current === requestVersion
        ) {
          setDogsState({
            ownerId: user._id,
            dogs: loadedDogs,
            error: null,
          });
        }
      })
      .catch((loadError: unknown) => {
        if (
          active &&
          authVersion.current === currentAuthVersion &&
          dataVersion.current === requestVersion
        ) {
          setDogsState({
            ownerId: user._id,
            dogs: [],
            error: getErrorMessage(loadError),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [status, user]);

  const runAction = async <T,>(
    request: () => Promise<T>,
    updateDogs: (currentDogs: Dog[], result: T) => Dog[],
  ) => {
    if (status !== "signedIn" || !userId) {
      throw new Error("You must be signed in to change dogs.");
    }

    const ownerId = userId;
    const currentAuthVersion = authVersion.current;
    setDogsState((currentState) => ({
      ownerId,
      dogs: currentState?.ownerId === ownerId ? currentState.dogs : [],
      error: null,
    }));

    try {
      const result = await request();
      if (authVersion.current !== currentAuthVersion) {
        return;
      }
      dataVersion.current += 1;
      setDogsState((currentState) => ({
        ownerId,
        dogs: updateDogs(
          currentState?.ownerId === ownerId ? currentState.dogs : [],
          result,
        ),
        error: null,
      }));
    } catch (actionError) {
      if (authVersion.current === currentAuthVersion) {
        setDogsState((currentState) => ({
          ownerId,
          dogs: currentState?.ownerId === ownerId ? currentState.dogs : [],
          error: getErrorMessage(actionError),
        }));
      }
      throw actionError;
    }
  };

  const addDog = async (dog: CreateDogInput) => {
    await runAction(
      () => createDog(dog),
      (currentDogs, savedDog) => [...currentDogs, savedDog],
    );
  };

  const updateDog = async (dogId: string, updates: UpdateDogInput) => {
    await runAction(
      () => updateDogRequest(dogId, updates),
      (currentDogs, updatedDog) =>
        currentDogs.map((dog) => (dog._id === dogId ? updatedDog : dog)),
    );
  };

  const deleteDog = async (dogId: string) => {
    await runAction(
      () => deleteDogRequest(dogId),
      (currentDogs) => currentDogs.filter((dog) => dog._id !== dogId),
    );
  };

  const addEncounter = async (dogId: string, encounter: NewEncounter) => {
    await runAction(
      () => addEncounterRequest(dogId, encounter),
      (currentDogs, updatedDog) =>
        currentDogs.map((dog) => (dog._id === dogId ? updatedDog : dog)),
    );
  };

  return (
    <DogsContext.Provider
      value={{
        dogs: status === "signedIn" ? dogs : [],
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
