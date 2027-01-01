import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { errorHandler } from "./middleware/errorHandler";
import authRouter from "./routes/auth";
import breedsRouter from "./routes/breeds";
import dogsRouter from "./routes/dogs";
import meRouter from "./routes/me";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();

app.use(cors());
app.use(express.json());
app.use("/auth", authRouter);
app.use("/me", meRouter);
app.use("/breeds", breedsRouter);
app.use("/dogs", dogsRouter);

app.get("/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});
app.use(errorHandler);

export default app;
