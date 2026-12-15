import app from "./app";
import { connectToDatabase } from "./db";
const port = Number(process.env.PORT || 3000);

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
