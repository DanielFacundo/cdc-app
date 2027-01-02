import type {
  Dog,
  Encounter,
  RecentDogsPage,
  UserStats,
} from "../types/dog";
import type { BreedCatalog, BreedCollection } from "../types/breed";
import type { User } from "../types/user";
import { getStoredToken } from "./authStorage";

export type NewEncounter = Omit<Encounter, "_id">;

export type GoogleSignInResponse = {
  token: string;
  user: User;
};

export type DogPhotoUpload = {
  publicId: string;
  version: number;
  signature: string;
};

export type DogPhotoSignature = {
  uploadUrl: string;
  fields: Record<string, string | number>;
};

export type CreateDogInput = Omit<
  Dog,
  | "_id"
  | "breedIds"
  | "breeds"
  | "createdAt"
  | "updatedAt"
  | "encounters"
  | "encounterCount"
  | "friendship"
  | "isPublic"
  | "lastSeenAt"
  | "photo"
> & {
  breedIds?: string[];
  isPublic?: boolean;
  encounters?: NewEncounter[];
};

export type UpdateDogInput = Partial<
  Pick<Dog, "name" | "breedIds" | "notes" | "isPublic">
> & {
  encounters?: NewEncounter[];
};

const REQUEST_TIMEOUT_MS = 10_000;
let unauthorizedHandler: (() => void) | undefined;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler ?? undefined;
}

function getApiUrl() {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new Error("EXPO_PUBLIC_API_URL is not configured.");
  }
  return apiUrl.replace(/\/+$/, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(payload: unknown, status: number) {
  const messages: string[] = [];

  if (isRecord(payload)) {
    if (typeof payload.error === "string") {
      messages.push(payload.error);
    }

    if (Array.isArray(payload.issues)) {
      for (const issue of payload.issues) {
        if (isRecord(issue) && typeof issue.message === "string") {
          const path =
            typeof issue.path === "string"
              ? issue.path
              : Array.isArray(issue.path)
                ? issue.path.join(".")
                : "";
          messages.push(path ? `${path}: ${issue.message}` : issue.message);
        }
      }
    }
  }

  return messages.length
    ? [...new Set(messages)].join(" ")
    : `Request failed with status ${status}.`;
}

async function request(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<Response> {
  const token = await getStoredToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    if (controller.signal.aborted) {
      throw new Error(
        "The server took too long to respond. Check that the API is running.",
      );
    }
    throw new Error(
      "Could not reach the server. Check your connection and that the API is running.",
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    if (response.status === 401) {
      unauthorizedHandler?.();
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ApiError(
        `Request failed with status ${response.status}.`,
        response.status,
      );
    }
    throw new ApiError(
      getErrorMessage(payload, response.status),
      response.status,
    );
  }

  return response;
}

async function requestJson<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await request(path, method, body);
  return (await response.json()) as T;
}

export function getDogs() {
  return requestJson<Dog[]>("/dogs");
}

export function getStats() {
  return requestJson<UserStats>("/me/stats");
}

export function getBreeds() {
  return requestJson<BreedCatalog>("/breeds");
}

export function getCollection() {
  return requestJson<BreedCollection>("/me/collection");
}

export function getRecentDogs(before?: string, limit = 20) {
  const query = [`limit=${encodeURIComponent(String(limit))}`];
  if (before !== undefined) {
    query.push(`before=${encodeURIComponent(before)}`);
  }
  return requestJson<RecentDogsPage>(`/dogs/recent?${query.join("&")}`);
}

export function signInWithGoogle(idToken: string) {
  return requestJson<GoogleSignInResponse>("/auth/google", "POST", {
    idToken,
  });
}

export function getCurrentUser() {
  return requestJson<User>("/auth/me");
}

export function getDog(id: string) {
  return requestJson<Dog>(`/dogs/${encodeURIComponent(id)}`);
}

export function createDog(dog: CreateDogInput) {
  return requestJson<Dog>("/dogs", "POST", dog);
}

export function updateDog(id: string, updates: UpdateDogInput) {
  return requestJson<Dog>(`/dogs/${encodeURIComponent(id)}`, "PATCH", updates);
}

export function getDogPhotoSignature(dogId: string) {
  return requestJson<DogPhotoSignature>(
    `/dogs/${encodeURIComponent(dogId)}/photo/signature`,
    "POST",
  );
}

export function setDogPhoto(dogId: string, photo: DogPhotoUpload) {
  return requestJson<Dog>(
    `/dogs/${encodeURIComponent(dogId)}/photo`,
    "PUT",
    photo,
  );
}

export function removeDogPhoto(dogId: string) {
  return requestJson<Dog>(
    `/dogs/${encodeURIComponent(dogId)}/photo`,
    "DELETE",
  );
}

export async function deleteDog(id: string) {
  await request(`/dogs/${encodeURIComponent(id)}`, "DELETE");
}

export function addEncounter(dogId: string, encounter: NewEncounter) {
  return requestJson<Dog>(
    `/dogs/${encodeURIComponent(dogId)}/encounters`,
    "POST",
    encounter,
  );
}
