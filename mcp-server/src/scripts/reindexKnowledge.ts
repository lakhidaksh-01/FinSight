import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { ingestKnowledge, KNOWLEDGE_SOURCE } from "../knowledge/ingestKnowledge.js";
import { chunkMarkdown } from "../knowledge/markdownChunker.js";

async function reindexKnowledge(): Promise<void> {
  const sourcePath = resolve(process.cwd(), "..", KNOWLEDGE_SOURCE);
  const markdown = await readFile(sourcePath, "utf8");
  const chunks = chunkMarkdown(markdown);
  console.log(`[finsight-mcp] Prepared ${chunks.length} chunks from ${KNOWLEDGE_SOURCE}`);

  await connectMongo();
  try {
    const dimensions = await ingestKnowledge(chunks);
    console.log(
      `[finsight-mcp] Re-indexed ${chunks.length} knowledge chunks (${dimensions} dimensions)`
    );
    console.log(
      "[finsight-mcp] Atlas Vector Search index is created or updated; Atlas builds it asynchronously"
    );
  } finally {
    await disconnectMongo();
  }
}

reindexKnowledge().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[finsight-mcp] Knowledge re-index failed: ${message}`);
  process.exitCode = 1;
});
