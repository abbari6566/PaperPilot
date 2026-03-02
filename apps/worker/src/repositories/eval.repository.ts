import { EvalRunStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { Prisma } from "@prisma/client";

type EvalResultInput = {
  evalRunId: string;
  evalCaseId: string;
  retrievedChunkIds: string[];
  hit: boolean;
  recallAt5: number;
};

export const evalRepository = {
  getRunWithCases(evalRunId: string) {
    return prisma.evalRun.findUnique({
      where: { id: evalRunId },
      include: {
        dataset: {
          include: {
            cases: true
          }
        }
      }
    });
  },

  async replaceRunResults(evalRunId: string, results: EvalResultInput[], avgRecallAt5: number) {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.evalResult.deleteMany({
        where: { evalRunId }
      });

      if (results.length > 0) {
        await tx.evalResult.createMany({
          data: results
        });
      }

      await tx.evalRun.update({
        where: { id: evalRunId },
        data: {
          status: EvalRunStatus.COMPLETED,
          avgRecallAt5,
          completedAt: new Date(),
          error: null
        }
      });
    });
  },

  setRunRunning(evalRunId: string) {
    return prisma.evalRun.update({
      where: { id: evalRunId },
      data: {
        status: EvalRunStatus.RUNNING,
        startedAt: new Date(),
        error: null
      }
    });
  },

  setRunFailed(evalRunId: string, error: string) {
    return prisma.evalRun.update({
      where: { id: evalRunId },
      data: {
        status: EvalRunStatus.FAILED,
        error,
        completedAt: new Date()
      }
    });
  }
};
