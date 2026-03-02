import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma";

type ChunkInsertInput = {
  documentId: string;
  chunkIndex: number;
  content: string;
  embedding: number[];
};

function vector(values: number[]): string {
  return `[${values.join(",")}]`;
}

export type RetrievedChunk = {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  score: number;
};

export const chunkRepository = {
  async replaceDocumentChunks(documentId: string, chunks: ChunkInsertInput[]): Promise<void> {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.chunk.deleteMany({ where: { documentId } });

      for (const chunk of chunks) {
        const embeddingVector = vector(chunk.embedding);
        await tx.$executeRaw(Prisma.sql`
          INSERT INTO "Chunk" ("id", "documentId", "chunkIndex", "content", "embedding", "createdAt")
          VALUES (${randomUUID()}::uuid, ${chunk.documentId}::uuid, ${chunk.chunkIndex}, ${chunk.content}, ${embeddingVector}::vector, NOW())
        `);
      }
    });
  },

  async searchByEmbedding(embedding: number[], limit: number): Promise<RetrievedChunk[]> {
    const embeddingVector = vector(embedding);
    return prisma.$queryRaw<RetrievedChunk[]>(Prisma.sql`
      SELECT
        "id",
        "documentId",
        "chunkIndex",
        "content",
        1 - ("embedding" <=> ${embeddingVector}::vector) AS "score"
      FROM "Chunk"
      ORDER BY "embedding" <=> ${embeddingVector}::vector
      LIMIT ${limit}
    `);
  },

  async searchByKeywords(question: string, limit: number): Promise<RetrievedChunk[]> {
    const terms = [...new Set(question.toLowerCase().match(/[a-z0-9]+/g) ?? [])].filter(
      (term) => term.length >= 4
    );

    if (terms.length === 0) {
      return [];
    }

    const patterns = terms.slice(0, 8).map((term) => `%${term}%`);
    const conditions = patterns.map((pattern) => Prisma.sql`LOWER("content") LIKE ${pattern}`);

    return prisma.$queryRaw<RetrievedChunk[]>(Prisma.sql`
      SELECT
        "id",
        "documentId",
        "chunkIndex",
        "content",
        0::double precision AS "score"
      FROM "Chunk"
      WHERE ${Prisma.join(conditions, " OR ")}
      LIMIT ${limit}
    `);
  }
};
