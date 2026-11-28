import { env } from "./config/env.js";
import { connectMongo, disconnectMongo } from "./db/mongo.js";
import { createApp } from "./app.js";

async function start(): Promise<void> {
  if (env.mongodbUri) {
    await connectMongo(env.mongodbUri);
    console.log("[finsight-mcp] Connected to MongoDB vault");
  } else {
    console.warn(
      "[finsight-mcp] WARNING: MONGODB_URI is not set. Starting without MongoDB connection (/health will report 503)."
    );
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[finsight-mcp] Express server listening on port ${env.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[finsight-mcp] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectMongo();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

start().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[finsight-mcp] Fatal startup error: ${message}`);
  process.exit(1);
});
