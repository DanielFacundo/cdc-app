import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { connectToDatabase } from "./db";
import { errorHandler } from "./middleware/errorHandler";
import dogsRouter from "./routes/dogs";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());
app.use("/dogs", dogsRouter);

app.get("/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});
app.use(errorHandler);

async function startServer() {
  await connectToDatabase();
  app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}

void startServer().catch((error: unknown) => {
  console.error("API startup failed:", error);
  process.exitCode = 1;
});
