import { Queue } from "bullmq";
import { QUEUE_NAMES } from "@paperpilot/shared";
import { redis } from "../providers/redis";

export const ingestionQueue = new Queue(QUEUE_NAMES.ingestion, {
  connection: redis
});

export const evaluationQueue = new Queue(QUEUE_NAMES.evaluation, {
  connection: redis
});
