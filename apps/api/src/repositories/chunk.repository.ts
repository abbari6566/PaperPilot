import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type RetrievedChunk = {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  score: number;
};

function toVectorLiteral(values: number[]): string {
  return `[${values.join(",")}]`;
}

export const chunkRepository = {
  async searchByEmbedding(embedding: number[], limit: number): Promise<RetrievedChunk[]> {
    const vector = toVectorLiteral(embedding);

    return prisma.$queryRaw<RetrievedChunk[]>(Prisma.sql`
      SELECT
        "id",
        "documentId",
        "chunkIndex",
        "content",
        1 - ("embedding" <=> ${vector}::vector) AS "score"
      FROM "Chunk"
      ORDER BY "embedding" <=> ${vector}::vector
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
