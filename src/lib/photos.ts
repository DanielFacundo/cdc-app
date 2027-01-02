import { fetch as expoFetch } from "expo/fetch";
import {
  ImageManipulator,
  SaveFormat,
} from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { getDogPhotoSignature, type DogPhotoUpload } from "./api";

const MAX_IMAGE_SIDE = 1600;
const UPLOAD_TIMEOUT_MS = 60_000;

export type DogPhotoSource = "library" | "camera";

export async function pickDogPhoto(source: DogPhotoSource) {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error(
        "Camera access is needed to take a photo. Enable camera permission in Settings or choose a photo from your library.",
      );
    }
  }

  const options = {
    mediaTypes: "images" as const,
    allowsEditing: true,
    aspect: [1, 1] as [number, number],
    quality: 1,
  };
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled) {
    return null;
  }

  const selectedPhoto = result.assets[0];
  if (!selectedPhoto?.uri) {
    throw new Error("The selected photo could not be opened. Try another one.");
  }
  return selectedPhoto.uri;
}

async function prepareDogPhoto(uri: string) {
  try {
    const context = ImageManipulator.manipulate(uri, {
      maxWidth: MAX_IMAGE_SIDE,
      maxHeight: MAX_IMAGE_SIDE,
    });
    const decodedImage = await context.renderAsync();
    const longestSide = Math.max(decodedImage.width, decodedImage.height);
    if (!Number.isFinite(longestSide) || longestSide <= 0) {
      throw new Error("Invalid image dimensions.");
    }

    const scale = Math.min(1, MAX_IMAGE_SIDE / longestSide);
    let image = decodedImage;
    if (scale < 1) {
      context.resize({
        width: Math.max(1, Math.floor(decodedImage.width * scale)),
        height: Math.max(1, Math.floor(decodedImage.height * scale)),
      });
      image = await context.renderAsync();
    }

    return await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.8,
    });
  } catch {
    throw new Error("Could not prepare this photo. Try choosing another image.");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getCloudinaryErrorMessage(payload: unknown) {
  if (
    isRecord(payload) &&
    isRecord(payload.error) &&
    typeof payload.error.message === "string"
  ) {
    return payload.error.message;
  }
  return null;
}

export async function uploadDogPhoto(dogId: string, photoUri: string) {
  const processedPhoto = await prepareDogPhoto(photoUri);
  const signedUpload = await getDogPhotoSignature(dogId);
  const form = new FormData();
  for (const [name, value] of Object.entries(signedUpload.fields)) {
    form.append(name, String(value));
  }
  form.append("file", new File(processedPhoto.uri));

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    UPLOAD_TIMEOUT_MS,
  );
  let response: Response;
  try {
    response = await expoFetch(signedUpload.uploadUrl, {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new Error("The photo upload timed out. Please try again.");
    }
    throw new Error(
      "Could not reach Cloudinary to upload the photo. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Cloudinary returned an unreadable upload response.");
  }

  if (!response.ok) {
    throw new Error(
      getCloudinaryErrorMessage(payload) ??
        "Cloudinary could not upload this photo. Please try again.",
    );
  }
  if (
    !isRecord(payload) ||
    typeof payload.public_id !== "string" ||
    payload.public_id.length === 0 ||
    typeof payload.version !== "number" ||
    !Number.isInteger(payload.version) ||
    payload.version <= 0 ||
    typeof payload.signature !== "string" ||
    payload.signature.length === 0
  ) {
    throw new Error("Cloudinary returned incomplete photo details.");
  }

  const uploadedPhoto: DogPhotoUpload = {
    publicId: payload.public_id,
    version: payload.version,
    signature: payload.signature,
  };
  return uploadedPhoto;
}
