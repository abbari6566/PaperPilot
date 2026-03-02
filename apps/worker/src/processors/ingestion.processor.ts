import { DocumentStatus } from "@prisma/client";
import type { Job } from "bullmq";
import type { IngestionJobPayload } from "@paperpilot/shared";
import { logger } from "../lib/logger";
import { documentRepository } from "../repositories/document.repository";
import { chunkRepository } from "../repositories/chunk.repository";
import { pdfService } from "../services/pdf.service";
import { chunkText } from "../services/text-chunking.service";
import { embeddingsService } from "../services/embeddings.service";

export async function processIngestionJob(job: Job<IngestionJobPayload>): Promise<void> {
  const { documentId, filePath } = job.data;
  logger.info({ jobId: job.id, documentId }, "Starting ingestion job");

  try {
    await documentRepository.updateStatus(documentId, DocumentStatus.PROCESSING);
    const text = await pdfService.extractText(filePath);
    const chunks = chunkText(text);
    const embeddings = await embeddingsService.embedBatch(chunks.map((chunk) => chunk.content));
    if (embeddings.length !== chunks.length) {
      throw new Error("Embedding count does not match chunk count");
    }
    const chunkRows = chunks.map((chunk, index) => {
      const embedding = embeddings[index];
      if (!embedding) {
        throw new Error(`Missing embedding for chunk index ${index}`);
      }
      return {
        documentId,
        chunkIndex: chunk.chunkIndex,
        content: chunk.content,
        embedding
      };
    });

    await chunkRepository.replaceDocumentChunks(documentId, chunkRows);

    await documentRepository.updateStatus(documentId, DocumentStatus.INDEXED);
    logger.info(
      { jobId: job.id, documentId, chunkCount: chunks.length },
      "Completed ingestion job"
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown ingestion error";
    await documentRepository.updateStatus(documentId, DocumentStatus.FAILED, message);
    logger.error({ err: error, jobId: job.id, documentId }, "Ingestion job failed");
    throw error;
  }
}
