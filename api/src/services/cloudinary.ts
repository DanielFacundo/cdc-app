import { randomUUID, timingSafeEqual } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

export type PhotoAsset = {
  publicId: string;
  version: number;
};

export type PhotoUrls = {
  thumbnailUrl: string;
  url: string;
};

type CloudinaryCredentials = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

type PhotoUploadFields = {
  api_key: string;
  timestamp: number;
  public_id: string;
  allowed_formats: string;
  transformation: string;
  signature: string;
};

const ALLOWED_FORMATS = "jpg,png,webp";
const INCOMING_TRANSFORMATION = "c_limit,h_1600,w_1600";

export class PhotoUploadsNotConfiguredError extends Error {
  constructor() {
    super("Photo uploads are not configured.");
    this.name = "PhotoUploadsNotConfiguredError";
  }
}

function readCredentials(): CloudinaryCredentials | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }
  return { cloudName, apiKey, apiSecret };
}

function requireCredentials() {
  const credentials = readCredentials();
  if (!credentials) {
    throw new PhotoUploadsNotConfiguredError();
  }
  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });
  return credentials;
}

export function assertPhotoUploadsConfigured() {
  requireCredentials();
}

export function createPhotoUploadSignature(dogId: string) {
  const credentials = requireCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedFields = {
    timestamp,
    public_id: `cdc-app/dogs/${dogId}/${randomUUID()}`,
    allowed_formats: ALLOWED_FORMATS,
    transformation: INCOMING_TRANSFORMATION,
  };
  const fields: PhotoUploadFields = {
    ...signedFields,
    api_key: credentials.apiKey,
    signature: cloudinary.utils.api_sign_request(
      signedFields,
      credentials.apiSecret,
    ),
  };

  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      credentials.cloudName,
    )}/image/upload`,
    fields,
  };
}

export function verifyPhotoUpload(
  dogId: string,
  photo: PhotoAsset & { signature: string },
) {
  const credentials = requireCredentials();
  const folderPrefix = `cdc-app/dogs/${dogId}/`;
  if (!photo.publicId.startsWith(folderPrefix)) {
    return false;
  }
  const generatedId = photo.publicId.slice(folderPrefix.length);
  if (!generatedId || generatedId.includes("/")) {
    return false;
  }
  if (!/^[a-f\d]+$/i.test(photo.signature)) {
    return false;
  }

  const expected = cloudinary.utils.api_sign_request(
    { public_id: photo.publicId, version: photo.version },
    credentials.apiSecret,
  );
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(photo.signature);
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export function getPhotoUrls(
  publicId: string,
  version: number,
): PhotoUrls | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) {
    return null;
  }

  const options = {
    cloud_name: cloudName,
    secure: true,
    resource_type: "image",
    type: "upload",
    version: String(version),
    fetch_format: "auto",
    quality: "auto",
  };

  return {
    thumbnailUrl: cloudinary.url(publicId, {
      ...options,
      width: 200,
      height: 200,
      crop: "fill",
      gravity: "auto",
    }),
    url: cloudinary.url(publicId, {
      ...options,
      width: 1200,
      crop: "limit",
    }),
  };
}

export async function deleteCloudinaryPhoto(publicId: string) {
  requireCredentials();
  await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    type: "upload",
    invalidate: true,
  });
}
