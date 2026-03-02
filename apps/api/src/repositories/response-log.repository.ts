import { prisma } from "../lib/prisma";

type CreateResponseLogInput = {
  queryLogId: string;
  answer: string;
  citedChunkIds: string[];
  latencyMs: number;
  modelVersion: string;
  promptVersion: string;
};

export const responseLogRepository = {
  create(input: CreateResponseLogInput) {
    return prisma.responseLog.create({
      data: input
    });
  }
};
