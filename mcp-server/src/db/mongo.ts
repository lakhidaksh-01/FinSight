import mongoose from "mongoose";
import { env } from "../config/env.js";

export async function connectMongo(uri: string = env.mongodbUri): Promise<void> {
  if (!uri) {
    throw new Error("MONGODB_URI is required to connect to MongoDB");
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  await mongoose.connect(uri);
}

export async function disconnectMongo(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
