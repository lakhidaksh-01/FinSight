import { env } from "../config/env.js";
import {
  ensureKnowledgeVectorIndex,
  KNOWLEDGE_VECTOR_INDEX,
  KnowledgeChunk,
} from "./knowledgeChunkModel.js";
import type { KnowledgeChunk as TextChunk } from "./markdownChunker.js";

export const KNOWLEDGE_SOURCE = "FINSIGHT_FRONTEND_KNOWLEDGE.md";
const EMBEDDING_BATCH_SIZE = 16;

interface EmbeddingItem {
  index: number;
  embedding: number[];
}

interface ChunkDiagnostic {
  chunkIndex: number;
  section: string;
  textLength: number;
}

export interface KnowledgeSearchResult {
  content: string;
  section: string;
  score: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isEmbeddingItem(value: unknown): value is EmbeddingItem {
  return (
    isRecord(value) &&
    Number.isInteger(value.index) &&
    Array.isArray(value.embedding) &&
    value.embedding.every(
      (dimension) => typeof dimension === "number" && Number.isFinite(dimension)
    )
  );
}

function sanitizeDiagnostic(value: unknown, texts: string[], apiKey: string): string {
  let message = typeof value === "string" ? value : JSON.stringify(value);
  for (const text of texts) {
    if (text) {
      message = message.split(text).join("[chunk text redacted]");
    }
  }
  if (apiKey) {
    message = message.split(apiKey).join("[API key redacted]");
  }
  return message.replace(/Bearer\s+\S+/gi, "Bearer [redacted]").slice(0, 500);
}

function getApiError(responseBody: unknown): unknown {
  if (!isRecord(responseBody)) {
    return responseBody;
  }
  if (isRecord(responseBody.error)) {
    const { message, type, code, param } = responseBody.error;
    return { message, type, code, param };
  }
  if (Array.isArray(responseBody.detail)) {
    return responseBody.detail.map((detail) => {
      if (!isRecord(detail)) {
        return detail;
      }
      return { loc: detail.loc, msg: detail.msg, type: detail.type };
    });
  }
  return responseBody.detail ?? responseBody.message ?? responseBody;
}

function describeChunk(metadata: ChunkDiagnostic): ChunkDiagnostic {
  return {
    chunkIndex: metadata.chunkIndex,
    section: metadata.section,
    textLength: metadata.textLength,
  };
}

async function diagnoseRejectedBatch(
  apiUrl: URL,
  apiKey: string,
  model: string,
  dimensions: number | undefined,
  inputType: string | undefined,
  batch: string[],
  metadata: ChunkDiagnostic[],
  offset: number
): Promise<void> {
  console.error(
    "[finsight-mcp] Embedding API rejected batch; testing items individually:",
    JSON.stringify(metadata.map(describeChunk))
  );
  let individuallyRejected = 0;

  for (let index = 0; index < batch.length; index += 1) {
    const body: Record<string, unknown> = {
      input: [batch[index]],
      model,
    };
    if (dimensions !== undefined) {
      body.dimensions = dimensions;
    }
    if (inputType) {
      body.input_type = inputType;
    }

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (response.ok) {
        continue;
      }

      individuallyRejected += 1;
      const responseText = await response.text();
      let responseBody: unknown = responseText;
      try {
        responseBody = JSON.parse(responseText);
      } catch {
        // Keep the text response for sanitized error reporting.
      }
      console.error(
        "[finsight-mcp] Embedding item rejected:",
        JSON.stringify({
          ...describeChunk(metadata[index]),
          status: response.status,
          cause: sanitizeDiagnostic(
            getApiError(responseBody),
            [batch[index]],
            apiKey
          ),
        })
      );
    } catch (error) {
      individuallyRejected += 1;
      console.error(
        "[finsight-mcp] Individual embedding diagnostic failed:",
        JSON.stringify({
          ...describeChunk(metadata[index]),
          cause: sanitizeDiagnostic(
            error instanceof Error ? error.message : String(error),
            [batch[index]],
            apiKey
          ),
        })
      );
    }
  }

  if (individuallyRejected === 0) {
    console.error(
      `[finsight-mcp] All ${batch.length} chunks in batch ${offset} were accepted individually; the rejection is batch-level.`
    );
  }
}

function getEmbeddingConfig() {
  if (!env.embeddingApiUrl || !env.embeddingModel || !env.embeddingApiKey) {
    throw new Error(
      "EMBEDDING_API_URL, EMBEDDING_MODEL, and EMBEDDING_API_KEY are required"
    );
  }

  let apiUrl: URL;
  try {
    apiUrl = new URL(env.embeddingApiUrl);
  } catch {
    throw new Error("EMBEDDING_API_URL must be a valid absolute URL");
  }
  if (apiUrl.protocol !== "https:" && apiUrl.protocol !== "http:") {
    throw new Error("EMBEDDING_API_URL must use HTTP or HTTPS");
  }

  return {
    apiUrl,
    apiKey: env.embeddingApiKey,
    model: env.embeddingModel,
    dimensions: env.embeddingDimensions,
  };
}

export async function createEmbeddings(
  texts: string[],
  mode: "document" | "query",
  diagnostics?: ChunkDiagnostic[]
): Promise<number[][]> {
  const config = getEmbeddingConfig();
  const inputType =
    mode === "document"
      ? env.embeddingDocumentInputType
      : env.embeddingQueryInputType;
  const embeddings: number[][] = [];

  for (let offset = 0; offset < texts.length; offset += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(offset, offset + EMBEDDING_BATCH_SIZE);
    const body: Record<string, unknown> = {
      input: batch,
      model: config.model,
    };
    if (config.dimensions !== undefined) {
      body.dimensions = config.dimensions;
    }
    if (inputType) {
      body.input_type = inputType;
    }

    const response = await fetch(config.apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const responseText = await response.text();
    let responseBody: unknown = responseText;
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      // The response may be plain text; report only a sanitized error below.
    }
    if (!response.ok) {
      if (response.status === 422 && diagnostics) {
        await diagnoseRejectedBatch(
          config.apiUrl,
          config.apiKey,
          config.model,
          config.dimensions,
          inputType,
          batch,
          diagnostics.slice(offset, offset + batch.length),
          offset
        );
      }
      const errorMessage = sanitizeDiagnostic(
        getApiError(responseBody),
        batch,
        config.apiKey
      );
      throw new Error(
        `Embedding API request failed (${response.status}): ${errorMessage}`
      );
    }
    if (!isRecord(responseBody) || !Array.isArray(responseBody.data)) {
      throw new Error("Embedding API response did not contain a data array");
    }

    const batchEmbeddings = responseBody.data.filter(isEmbeddingItem);
    if (batchEmbeddings.length !== batch.length) {
      throw new Error("Embedding API returned an invalid number or shape of vectors");
    }

    const orderedEmbeddings = batchEmbeddings.sort(
      (left, right) => left.index - right.index
    );
    orderedEmbeddings.forEach((item, index) => {
      const vector = item.embedding;
      if (item.index !== index) {
        throw new Error("Embedding API response indexes do not match the input batch");
      }
      if (vector.length === 0 || (config.dimensions && vector.length !== config.dimensions)) {
        throw new Error(
          `Embedding API returned ${vector.length} dimensions; expected ${
            config.dimensions ?? "a non-empty vector"
          }`
        );
      }
      embeddings.push(vector);
    });
  }

  const dimensions = embeddings[0]?.length;
  if (!dimensions || embeddings.some((embedding) => embedding.length !== dimensions)) {
    throw new Error("Embedding API returned vectors with inconsistent dimensions");
  }
  return embeddings;
}

export async function ingestKnowledge(chunks: TextChunk[]): Promise<number> {
  if (chunks.length === 0) {
    throw new Error("No knowledge chunks were produced; refusing to replace the index");
  }

  const embeddings = await createEmbeddings(
    chunks.map((chunk) => chunk.content),
    "document",
    chunks.map((chunk, chunkIndex) => ({
      chunkIndex,
      section: chunk.section,
      textLength: chunk.content.length,
    }))
  );
  const operations = chunks.map((chunk, chunkIndex) => ({
    updateOne: {
      filter: { source: KNOWLEDGE_SOURCE, chunkIndex },
      update: {
        $set: {
          section: chunk.section,
          content: chunk.content,
          embedding: embeddings[chunkIndex],
          embeddingModel: env.embeddingModel,
        },
        $setOnInsert: { source: KNOWLEDGE_SOURCE, chunkIndex },
      },
      upsert: true,
    },
  }));

  await KnowledgeChunk.bulkWrite(operations, { ordered: true });
  await KnowledgeChunk.deleteMany({
    source: KNOWLEDGE_SOURCE,
    chunkIndex: { $gte: chunks.length },
  });
  await ensureKnowledgeVectorIndex(embeddings[0].length);
  return embeddings[0].length;
}

export async function searchKnowledge(
  query: string,
  limit = 5
): Promise<KnowledgeSearchResult[]> {
  if (!query.trim()) {
    throw new Error("Knowledge search query must not be empty");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error("Knowledge search limit must be an integer between 1 and 50");
  }

  const [queryVector] = await createEmbeddings([query], "query");
  return KnowledgeChunk.aggregate<KnowledgeSearchResult>([
    {
      $vectorSearch: {
        index: KNOWLEDGE_VECTOR_INDEX,
        path: "embedding",
        queryVector,
        numCandidates: Math.max(limit * 20, 100),
        limit,
        filter: { source: KNOWLEDGE_SOURCE },
      },
    },
    {
      $project: {
        _id: 0,
        content: 1,
        section: 1,
        score: { $meta: "vectorSearchScore" },
      },
    },
  ]);
}
