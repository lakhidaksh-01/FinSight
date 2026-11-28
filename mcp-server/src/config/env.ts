import "dotenv/config";

export interface EnvConfig {
  nodeEnv: string;
  port: number;
  mcpPublicUrl: string;
  finsightApiUrl: string;
  allowedOrigins: string[];
  mongodbUri: string;
  vaultEncryptionKey: string;
  tokenSigningSecret: string;
}

function parseAllowedOrigins(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) {
    return ["http://localhost:5173"];
  }
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const port = Number.parseInt(process.env.PORT ?? "4000", 10) || 4000;

export const env: EnvConfig = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port,
  mcpPublicUrl: (process.env.MCP_PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/+$/, ""),
  finsightApiUrl: (process.env.FINSIGHT_API_URL ?? "http://localhost:5000").replace(/\/+$/, ""),
  allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
  mongodbUri: process.env.MONGODB_URI ?? "",
  vaultEncryptionKey: process.env.VAULT_ENCRYPTION_KEY ?? "",
  tokenSigningSecret: process.env.TOKEN_SIGNING_SECRET ?? "",
};
