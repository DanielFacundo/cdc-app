import type { Dog, Encounter } from "../types/dog";

export type NewEncounter = Omit<Encounter, "_id">;

export type CreateDogInput = Omit<
  Dog,
  "_id" | "createdAt" | "updatedAt" | "encounters"
> & {
  encounters?: NewEncounter[];
};

export type UpdateDogInput = Partial<Pick<Dog, "name" | "breed" | "notes">> & {
  encounters?: NewEncounter[];
};

const REQUEST_TIMEOUT_MS = 10_000;

function getApiUrl() {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  console.log("API URL:", apiUrl);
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
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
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
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new Error(`Request failed with status ${response.status}.`);
    }
    throw new Error(getErrorMessage(payload, response.status));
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

export function getDog(id: string) {
  return requestJson<Dog>(`/dogs/${encodeURIComponent(id)}`);
}

export function createDog(dog: CreateDogInput) {
  return requestJson<Dog>("/dogs", "POST", dog);
}

export function updateDog(id: string, updates: UpdateDogInput) {
  return requestJson<Dog>(`/dogs/${encodeURIComponent(id)}`, "PATCH", updates);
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
