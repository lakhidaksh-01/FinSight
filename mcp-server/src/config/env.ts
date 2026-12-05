import "dotenv/config";

export interface EnvConfig {
  nodeEnv: string;
  port: number;
  mcpPublicUrl: string;
  finsightApiUrl: string;
  allowedOrigins: string[];
  mongodbUri: string;
  embeddingApiUrl: string;
  embeddingApiKey: string;
  embeddingModel: string;
  embeddingDimensions?: number;
  embeddingDocumentInputType?: string;
  embeddingQueryInputType?: string;
  vaultEncryptionKey: string;
  tokenSigningSecret: string;
  llmProvider: string;
  llmModel: string;
  llmApiKey: string;
  llmBaseUrl?: string;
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

function parseEmbeddingDimensions(raw: string | undefined): number | undefined {
  if (!raw?.trim()) {
    return undefined;
  }

  const dimensions = Number(raw);
  if (!Number.isInteger(dimensions) || dimensions < 1) {
    throw new Error("EMBEDDING_DIMENSIONS must be a positive integer");
  }
  return dimensions;
}

const port = Number.parseInt(process.env.PORT ?? "4000", 10) || 4000;

export const env: EnvConfig = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port,
  mcpPublicUrl: (process.env.MCP_PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/+$/, ""),
  finsightApiUrl: (process.env.FINSIGHT_API_URL ?? "http://localhost:5000").replace(/\/+$/, ""),
  allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
  mongodbUri: process.env.MONGODB_URI ?? "",
  embeddingApiUrl: process.env.EMBEDDING_API_URL ?? "",
  embeddingApiKey: process.env.EMBEDDING_API_KEY ?? "",
  embeddingModel: process.env.EMBEDDING_MODEL ?? "",
  embeddingDimensions: parseEmbeddingDimensions(process.env.EMBEDDING_DIMENSIONS),
  embeddingDocumentInputType: process.env.EMBEDDING_DOCUMENT_INPUT_TYPE,
  embeddingQueryInputType: process.env.EMBEDDING_QUERY_INPUT_TYPE,
  vaultEncryptionKey: process.env.VAULT_ENCRYPTION_KEY ?? "",
  tokenSigningSecret: process.env.TOKEN_SIGNING_SECRET ?? "",
  llmProvider: process.env.LLM_PROVIDER ?? "openai",
  llmModel: process.env.LLM_MODEL ?? "gpt-4o",
  llmApiKey: process.env.LLM_API_KEY ?? "",
  llmBaseUrl: process.env.LLM_BASE_URL,
};
