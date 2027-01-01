import mongoose, { Schema } from "mongoose";
import { getBreed } from "../domain/breeds";
import { getFriendship } from "../domain/friendship";
import { getPhotoUrls } from "../services/cloudinary";
import type { PhotoAsset } from "../services/cloudinary";

const encounterSchema = new Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    location: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { _id: true },
);

const photoAssetSchema = new Schema<PhotoAsset>(
  {
    publicId: {
      type: String,
      required: true,
    },
    version: {
      type: Number,
      required: true,
    },
  },
  { _id: false },
);

const dogSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    breedIds: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
    },
    photoAsset: { type: photoAssetSchema, default: undefined },
    encounters: {
      type: [encounterSchema],
      default: [],
    },
    lastSeenAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_document, value) {
        delete value.photoAsset;
        return value;
      },
    },
  },
);

dogSchema.index({ isPublic: 1, lastSeenAt: -1, _id: -1 });

dogSchema.virtual("encounterCount").get(function () {
  return this.encounters.length;
});

dogSchema.virtual("friendship").get(function () {
  return getFriendship(this.encounters.length);
});

dogSchema.virtual("breeds").get(function () {
  return (this.breedIds ?? []).flatMap((id) => {
    const breed = getBreed(id);
    return breed ? [{ id: breed.id, name: breed.name }] : [];
  });
});

dogSchema.virtual("photo").get(function () {
  return this.photoAsset
    ? getPhotoUrls(this.photoAsset.publicId, this.photoAsset.version)
    : null;
});

type DogRecord = mongoose.InferSchemaType<typeof dogSchema> & {
  photoAsset?: PhotoAsset;
};

const Dog = mongoose.model<DogRecord>("Dog", dogSchema);

export default Dog;
