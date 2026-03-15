import { EvalRunStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const evalRepository = {
  createDataset(name: string, description?: string) {
    return prisma.evalDataset.create({
      data: { name, description }
    });
  },

  listDatasets() {
    return prisma.evalDataset.findMany({
      include: {
        _count: {
          select: { cases: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  },

  createCase(datasetId: string, query: string, expectedChunkIds: string[]) {
    return prisma.evalCase.create({
      data: {
        datasetId,
        query,
        expectedChunkIds
      }
    });
  },

  createRun(datasetId: string) {
    return prisma.evalRun.create({
      data: {
        datasetId,
        status: EvalRunStatus.PENDING
      }
    });
  },

  listRuns() {
    return prisma.evalRun.findMany({
      include: {
        dataset: true,
        _count: {
          select: {
            results: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  }
};
