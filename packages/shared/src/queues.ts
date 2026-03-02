export const QUEUE_NAMES = {
  ingestion: "ingestion",
  evaluation: "evaluation"
} as const;

export type IngestionJobPayload = {
  documentId: string;
  filePath: string;
};

export type EvaluationJobPayload = {
  evalRunId: string;
};
