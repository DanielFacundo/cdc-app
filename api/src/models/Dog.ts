import mongoose, { Schema } from "mongoose";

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
    breed: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    encounters: {
      type: [encounterSchema],
      default: [],
    },
    lastSeenAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

dogSchema.index({ isPublic: 1, lastSeenAt: -1, _id: -1 });

const Dog = mongoose.model("Dog", dogSchema);

export default Dog;
