import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useAuth } from "./AuthContext";
import type { Dog, UserStats } from "../types/dog";
import {
  addEncounter as addEncounterRequest,
  createDog,
  deleteDog as deleteDogRequest,
  getDogs,
  getStats,
  removeDogPhoto as removeDogPhotoRequest,
  setDogPhoto as setDogPhotoRequest,
  updateDog as updateDogRequest,
  type CreateDogInput,
  type DogPhotoUpload,
  type NewEncounter,
  type UpdateDogInput,
} from "../lib/api";

type DogsContextValue = {
  dogs: Dog[];
  loading: boolean;
  error: string | null;
  addDog: (dog: CreateDogInput) => Promise<Dog>;
  updateDog: (dogId: string, updates: UpdateDogInput) => Promise<void>;
  deleteDog: (dogId: string) => Promise<void>;
  setDogPhoto: (dogId: string, photo: DogPhotoUpload) => Promise<void>;
  removeDogPhoto: (dogId: string) => Promise<void>;
  addEncounter: (
    dogId: string,
    encounter: NewEncounter,
  ) => Promise<Dog>;
  stats: UserStats | null;
  statsLoading: boolean;
  statsError: string | null;
  refreshStats: () => Promise<UserStats | null>;
};

type DogsState = {
  ownerId: string;
  dogs: Dog[];
  error: string | null;
};

type StatsState = {
  ownerId: string;
  stats: UserStats | null;
  loading: boolean;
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
  const [statsState, setStatsState] = useState<StatsState | null>(null);
  const dataVersion = useRef(0);
  const authVersion = useRef(0);
  const statsRequestVersion = useRef(0);
  const { status, user } = useAuth();
  const userId = status === "signedIn" ? user?._id : undefined;
  const currentDogsState =
    userId && dogsState?.ownerId === userId ? dogsState : null;
  const dogs = currentDogsState?.dogs ?? [];
  const error = currentDogsState?.error ?? null;
  const loading =
    status === "loading" ||
    (status === "signedIn" && (!userId || !currentDogsState));
  const currentStatsState =
    userId && statsState?.ownerId === userId ? statsState : null;
  const stats = currentStatsState?.stats ?? null;
  const statsLoading =
    status === "signedIn" &&
    (!userId || !currentStatsState || currentStatsState.loading);
  const statsError = currentStatsState?.error ?? null;

  const loadStats = useCallback(
    async (
      ownerId: string,
      expectedAuthVersion: number,
    ): Promise<UserStats | null> => {
      const currentRequestVersion = ++statsRequestVersion.current;
      setStatsState((currentState) => ({
        ownerId,
        stats: currentState?.ownerId === ownerId ? currentState.stats : null,
        loading: true,
        error: null,
      }));

      try {
        const loadedStats = await getStats();
        if (
          authVersion.current === expectedAuthVersion &&
          statsRequestVersion.current === currentRequestVersion
        ) {
          setStatsState({
            ownerId,
            stats: loadedStats,
            loading: false,
            error: null,
          });
        }
        return loadedStats;
      } catch (statsLoadError) {
        if (
          authVersion.current === expectedAuthVersion &&
          statsRequestVersion.current === currentRequestVersion
        ) {
          setStatsState((currentState) => ({
            ownerId,
            stats: currentState?.ownerId === ownerId ? currentState.stats : null,
            loading: false,
            error: getErrorMessage(statsLoadError),
          }));
        }
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const currentAuthVersion = ++authVersion.current;
    const requestVersion = dataVersion.current;
    statsRequestVersion.current += 1;

    if (status !== "signedIn" || !user) {
      setStatsState(null);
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

    void loadStats(user._id, currentAuthVersion);

    return () => {
      active = false;
    };
  }, [loadStats, status, user]);

  const refreshStats = useCallback(() => {
    if (status !== "signedIn" || !userId) {
      return Promise.resolve(null);
    }

    return loadStats(userId, authVersion.current);
  }, [loadStats, status, userId]);

  const runAction = async <T,>(
    request: () => Promise<T>,
    updateDogs: (currentDogs: Dog[], result: T) => Dog[],
    refreshStatsAfter = false,
  ): Promise<T> => {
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
        return result;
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
      if (refreshStatsAfter) {
        await loadStats(ownerId, currentAuthVersion);
      }
      return result;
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

  const addDog = (dog: CreateDogInput) =>
    runAction(
      () => createDog(dog),
      (currentDogs, savedDog) => [...currentDogs, savedDog],
      true,
    );

  const updateDog = async (dogId: string, updates: UpdateDogInput) => {
    await runAction(
      () => updateDogRequest(dogId, updates),
      (currentDogs, updatedDog) =>
        currentDogs.map((dog) => (dog._id === dogId ? updatedDog : dog)),
      updates.encounters !== undefined || updates.breedIds !== undefined,
    );
  };

  const deleteDog = async (dogId: string) => {
    await runAction(
      () => deleteDogRequest(dogId),
      (currentDogs) => currentDogs.filter((dog) => dog._id !== dogId),
      true,
    );
  };

  const setDogPhoto = async (dogId: string, photo: DogPhotoUpload) => {
    await runAction(
      () => setDogPhotoRequest(dogId, photo),
      (currentDogs, updatedDog) =>
        currentDogs.map((dog) => (dog._id === dogId ? updatedDog : dog)),
    );
  };

  const removeDogPhoto = async (dogId: string) => {
    await runAction(
      () => removeDogPhotoRequest(dogId),
      (currentDogs, updatedDog) =>
        currentDogs.map((dog) => (dog._id === dogId ? updatedDog : dog)),
    );
  };

  const addEncounter = async (dogId: string, encounter: NewEncounter) => {
    return runAction(
      () => addEncounterRequest(dogId, encounter),
      (currentDogs, updatedDog) =>
        currentDogs.map((dog) => (dog._id === dogId ? updatedDog : dog)),
      true,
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
        setDogPhoto,
        removeDogPhoto,
        addEncounter,
        stats,
        statsLoading,
        statsError,
        refreshStats,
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
