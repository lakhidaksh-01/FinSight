import mongoose, { Schema, type Document } from "mongoose";

export interface OAuthClientDoc extends Document {
  clientId: string;
  clientSecretHash?: string;
  clientName: string;
  redirectUris: string[];
  grantTypes: string[];
  responseTypes: string[];
  tokenEndpointAuthMethod: "none" | "client_secret_post";
  scope: string;
  createdAt: Date;
  updatedAt: Date;
}

const oauthClientSchema = new Schema<OAuthClientDoc>(
  {
    clientId: { type: String, required: true, unique: true, index: true },
    clientSecretHash: { type: String },
    clientName: { type: String, required: true, trim: true },
    redirectUris: { type: [String], required: true },
    grantTypes: { type: [String], default: ["authorization_code", "refresh_token"] },
    responseTypes: { type: [String], default: ["code"] },
    tokenEndpointAuthMethod: {
      type: String,
      enum: ["none", "client_secret_post"],
      default: "none",
    },
    scope: { type: String, default: "mcp:read" },
  },
  { timestamps: true, collection: "oauth_clients" }
);

export const OAuthClient =
  mongoose.models.OAuthClient ||
  mongoose.model<OAuthClientDoc>("OAuthClient", oauthClientSchema);

export interface OAuthCodeDoc extends Document {
  codeHash: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  vaultSessionId: string;
  userId?: string;
  scope: string;
  expiresAt: Date;
}

const oauthCodeSchema = new Schema<OAuthCodeDoc>(
  {
    codeHash: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true },
    redirectUri: { type: String, required: true },
    codeChallenge: { type: String, required: true },
    vaultSessionId: { type: String, required: true },
    userId: { type: String },
    scope: { type: String, default: "mcp:read" },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "oauth_codes" }
);

oauthCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OAuthCode =
  mongoose.models.OAuthCode ||
  mongoose.model<OAuthCodeDoc>("OAuthCode", oauthCodeSchema);

export interface OAuthRefreshTokenDoc extends Document {
  tokenHash: string;
  clientId: string;
  vaultSessionId: string;
  userId?: string;
  scope: string;
  revoked: boolean;
  expiresAt: Date;
}

const oauthRefreshTokenSchema = new Schema<OAuthRefreshTokenDoc>(
  {
    tokenHash: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true },
    vaultSessionId: { type: String, required: true, index: true },
    userId: { type: String },
    scope: { type: String, default: "mcp:read" },
    revoked: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "oauth_refresh_tokens" }
);

oauthRefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OAuthRefreshToken =
  mongoose.models.OAuthRefreshToken ||
  mongoose.model<OAuthRefreshTokenDoc>("OAuthRefreshToken", oauthRefreshTokenSchema);
