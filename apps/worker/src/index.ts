import { Worker } from "bullmq";
import { QUEUE_NAMES } from "@paperpilot/shared";
import { redis } from "./providers/redis";
import { logger } from "./lib/logger";
import { processIngestionJob } from "./processors/ingestion.processor";
import { processEvaluationJob } from "./processors/evaluation.processor";

const ingestionWorker = new Worker(QUEUE_NAMES.ingestion, processIngestionJob, {
  connection: redis,
  concurrency: 3
});

const evaluationWorker = new Worker(QUEUE_NAMES.evaluation, processEvaluationJob, {
  connection: redis,
  concurrency: 2
});

ingestionWorker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "Ingestion job completed");
});

ingestionWorker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err }, "Ingestion job failed");
});

evaluationWorker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "Evaluation job completed");
});

evaluationWorker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err }, "Evaluation job failed");
});

logger.info("PaperPilot worker started");
