import mongoose, { Schema, type Document } from "mongoose";

export interface KnowledgeChunkDoc extends Document {
  source: string;
  chunkIndex: number;
  section: string;
  content: string;
  embedding: number[];
  embeddingModel: string;
  createdAt: Date;
  updatedAt: Date;
}

export const KNOWLEDGE_VECTOR_INDEX = "knowledge_vector_index";

const knowledgeChunkSchema = new Schema<KnowledgeChunkDoc>(
  {
    source: { type: String, required: true },
    chunkIndex: { type: Number, required: true },
    section: { type: String, required: true },
    content: { type: String, required: true },
    embedding: { type: [Number], required: true },
    embeddingModel: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: "knowledge_chunks",
  }
);

knowledgeChunkSchema.index({ source: 1, chunkIndex: 1 }, { unique: true });

export const KnowledgeChunk =
  mongoose.models.KnowledgeChunk ||
  mongoose.model<KnowledgeChunkDoc>("KnowledgeChunk", knowledgeChunkSchema);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function indexMatches(
  definition: unknown,
  dimensions: number
): boolean {
  if (!isRecord(definition) || !Array.isArray(definition.fields)) {
    return false;
  }

  const fields = definition.fields.filter(isRecord);
  const vectorField = fields.find((field) => field.path === "embedding");
  const sourceFilter = fields.find(
    (field) => field.path === "source" && field.type === "filter"
  );
  return (
    fields.length === 2 &&
    vectorField?.type === "vector" &&
    vectorField.numDimensions === dimensions &&
    vectorField.similarity === "cosine" &&
    sourceFilter !== undefined
  );
}

export async function ensureKnowledgeVectorIndex(dimensions: number): Promise<void> {
  const definition = {
    fields: [
      {
        type: "vector",
        path: "embedding",
        numDimensions: dimensions,
        similarity: "cosine",
      },
      { type: "filter", path: "source" },
    ],
  };
  const existing = (await KnowledgeChunk.listSearchIndexes()).find(
    (index) => index.name === KNOWLEDGE_VECTOR_INDEX
  );

  if (!existing) {
    await KnowledgeChunk.createSearchIndex({
      name: KNOWLEDGE_VECTOR_INDEX,
      type: "vectorSearch",
      definition,
    });
    return;
  }

  if (!indexMatches(existing.latestDefinition, dimensions)) {
    await KnowledgeChunk.updateSearchIndex(KNOWLEDGE_VECTOR_INDEX, definition);
  }
}
