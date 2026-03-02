CREATE EXTENSION IF NOT EXISTS vector;

CREATE TYPE "DocumentStatus" AS ENUM ('UPLOADED', 'PROCESSING', 'INDEXED', 'FAILED');
CREATE TYPE "EvalRunStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

CREATE TABLE "Document" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "filePath" TEXT NOT NULL,
  "status" "DocumentStatus" NOT NULL DEFAULT 'UPLOADED',
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "indexedAt" TIMESTAMP(3),
  CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Chunk" (
  "id" UUID NOT NULL,
  "documentId" UUID NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "content" TEXT NOT NULL,
  "embedding" vector(1536) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Chunk_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "QueryLog" (
  "id" UUID NOT NULL,
  "question" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QueryLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ResponseLog" (
  "id" UUID NOT NULL,
  "queryLogId" UUID NOT NULL,
  "answer" TEXT NOT NULL,
  "citedChunkIds" TEXT[] NOT NULL,
  "latencyMs" INTEGER NOT NULL,
  "modelVersion" TEXT NOT NULL,
  "promptVersion" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ResponseLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EvalDataset" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EvalDataset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EvalCase" (
  "id" UUID NOT NULL,
  "datasetId" UUID NOT NULL,
  "query" TEXT NOT NULL,
  "expectedChunkIds" TEXT[] NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EvalCase_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EvalRun" (
  "id" UUID NOT NULL,
  "datasetId" UUID NOT NULL,
  "status" "EvalRunStatus" NOT NULL DEFAULT 'PENDING',
  "avgRecallAt5" DOUBLE PRECISION,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "EvalRun_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EvalResult" (
  "id" UUID NOT NULL,
  "evalRunId" UUID NOT NULL,
  "evalCaseId" UUID NOT NULL,
  "retrievedChunkIds" TEXT[] NOT NULL,
  "hit" BOOLEAN NOT NULL,
  "recallAt5" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EvalResult_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Chunk"
ADD CONSTRAINT "Chunk_documentId_fkey"
FOREIGN KEY ("documentId") REFERENCES "Document"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ResponseLog"
ADD CONSTRAINT "ResponseLog_queryLogId_fkey"
FOREIGN KEY ("queryLogId") REFERENCES "QueryLog"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EvalCase"
ADD CONSTRAINT "EvalCase_datasetId_fkey"
FOREIGN KEY ("datasetId") REFERENCES "EvalDataset"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EvalRun"
ADD CONSTRAINT "EvalRun_datasetId_fkey"
FOREIGN KEY ("datasetId") REFERENCES "EvalDataset"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EvalResult"
ADD CONSTRAINT "EvalResult_evalRunId_fkey"
FOREIGN KEY ("evalRunId") REFERENCES "EvalRun"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "Chunk_documentId_chunkIndex_key" ON "Chunk"("documentId", "chunkIndex");
CREATE UNIQUE INDEX "EvalResult_evalRunId_evalCaseId_key" ON "EvalResult"("evalRunId", "evalCaseId");

CREATE INDEX chunk_embedding_idx
ON "Chunk"
USING ivfflat ("embedding" vector_cosine_ops)
WITH (lists = 100);
