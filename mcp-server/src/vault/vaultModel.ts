import mongoose, { Schema, type Document } from "mongoose";

export type SessionType = "oauth" | "chat";

export interface VaultSessionDoc extends Document {
  sessionId: string;
  sessionType: SessionType;
  userId?: string;
  chatJti?: string;
  encryptedJwt: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const vaultSessionSchema = new Schema<VaultSessionDoc>(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    sessionType: {
      type: String,
      required: true,
      enum: ["oauth", "chat"],
    },
    userId: {
      type: String,
      index: true,
    },
    chatJti: {
      type: String,
    },
    encryptedJwt: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "vault_sessions",
  }
);

// Automatically remove expired sessions via MongoDB TTL index
vaultSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const VaultSession =
  mongoose.models.VaultSession ||
  mongoose.model<VaultSessionDoc>("VaultSession", vaultSessionSchema);
