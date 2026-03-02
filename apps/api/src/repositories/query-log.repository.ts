import { prisma } from "../lib/prisma";

export const queryLogRepository = {
  create(question: string) {
    return prisma.queryLog.create({
      data: { question }
    });
  }
};
