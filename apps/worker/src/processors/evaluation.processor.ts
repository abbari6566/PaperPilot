import type { Job } from "bullmq";
import type { EvaluationJobPayload } from "@paperpilot/shared";
import { logger } from "../lib/logger";
import { embeddingsService } from "../services/embeddings.service";
import { chunkRepository } from "../repositories/chunk.repository";
import { evalRepository } from "../repositories/eval.repository";

export async function processEvaluationJob(job: Job<EvaluationJobPayload>): Promise<void> {
  const { evalRunId } = job.data;
  logger.info({ jobId: job.id, evalRunId }, "Starting evaluation job");

  try {
    await evalRepository.setRunRunning(evalRunId);
    const run = await evalRepository.getRunWithCases(evalRunId);
    if (!run) {
      throw new Error(`EvalRun not found: ${evalRunId}`);
    }

    const perCaseResults = [];

    for (const evalCase of run.dataset.cases) {
      const embedding = await embeddingsService.embedOne(evalCase.query);
      const [semanticResults, keywordResults] = await Promise.all([
        chunkRepository.searchByEmbedding(embedding, 5),
        chunkRepository.searchByKeywords(evalCase.query, 5)
      ]);

      const merged = new Map<string, (typeof semanticResults)[number]>();
      for (const chunk of semanticResults) {
        merged.set(chunk.id, chunk);
      }
      for (const chunk of keywordResults) {
        if (!merged.has(chunk.id)) {
          merged.set(chunk.id, chunk);
        }
      }

      const retrievedChunkIds = [...merged.values()].slice(0, 5).map((chunk) => chunk.id);
      const hits = evalCase.expectedChunkIds.filter((id) => retrievedChunkIds.includes(id));
      const recallAt5 = hits.length / evalCase.expectedChunkIds.length;

      perCaseResults.push({
        evalRunId,
        evalCaseId: evalCase.id,
        retrievedChunkIds,
        hit: hits.length > 0,
        recallAt5
      });
    }

    const avgRecallAt5 =
      perCaseResults.length === 0
        ? 0
        : perCaseResults.reduce((sum, result) => sum + result.recallAt5, 0) /
          perCaseResults.length;

    await evalRepository.replaceRunResults(evalRunId, perCaseResults, avgRecallAt5);
    logger.info({ jobId: job.id, evalRunId, avgRecallAt5 }, "Completed evaluation job");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown evaluation error";
    await evalRepository.setRunFailed(evalRunId, message);
    logger.error({ err: error, jobId: job.id, evalRunId }, "Evaluation job failed");
    throw error;
  }
}
