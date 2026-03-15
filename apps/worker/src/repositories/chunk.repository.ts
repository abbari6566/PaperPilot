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
  documentTitle: string;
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
        c."id",
        c."documentId",
        d."title" AS "documentTitle",
        c."chunkIndex",
        c."content",
        1 - (c."embedding" <=> ${embeddingVector}::vector) AS "score"
      FROM "Chunk" c
      INNER JOIN "Document" d ON d."id" = c."documentId"
      ORDER BY c."embedding" <=> ${embeddingVector}::vector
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
    const conditions = patterns.map(
      (pattern) => Prisma.sql`(LOWER(c."content") LIKE ${pattern} OR LOWER(d."title") LIKE ${pattern})`
    );
    const titleScore = Prisma.join(
      patterns.map(
        (pattern) => Prisma.sql`CASE WHEN LOWER(d."title") LIKE ${pattern} THEN 3 ELSE 0 END`
      ),
      " + "
    );
    const contentScore = Prisma.join(
      patterns.map(
        (pattern) => Prisma.sql`CASE WHEN LOWER(c."content") LIKE ${pattern} THEN 1 ELSE 0 END`
      ),
      " + "
    );

    return prisma.$queryRaw<RetrievedChunk[]>(Prisma.sql`
      SELECT
        c."id",
        c."documentId",
        d."title" AS "documentTitle",
        c."chunkIndex",
        c."content",
        (${titleScore}) + (${contentScore})::double precision AS "score"
      FROM "Chunk" c
      INNER JOIN "Document" d ON d."id" = c."documentId"
      WHERE ${Prisma.join(conditions, " OR ")}
      ORDER BY "score" DESC, c."chunkIndex" ASC
      LIMIT ${limit}
    `);
  }
};
