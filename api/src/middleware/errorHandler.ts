import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { PhotoUploadsNotConfiguredError } from "../services/cloudinary";

function isMalformedJson(error: unknown) {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400 &&
    "type" in error &&
    error.type === "entity.parse.failed"
  );
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: "Invalid request body.",
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  if (error instanceof PhotoUploadsNotConfiguredError) {
    response.status(503).json({
      error: "Photo uploads are not configured.",
    });
    return;
  }

  if (isMalformedJson(error)) {
    response.status(400).json({ error: "Malformed JSON request body." });
    return;
  }

  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    response.status(400).json({ error: "Invalid data.", details: error.message });
    return;
  }

  console.error("Unhandled API error:", error);
  response.status(500).json({ error: "Internal server error." });
};
