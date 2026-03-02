import type { Express } from "express";
import { documentRepository } from "../repositories/document.repository";
import { ingestionQueue } from "../queues";
import { HttpError } from "../lib/http-error";

export const ingestionService = {
  async createDocumentAndQueue(file: Express.Multer.File) {
    if (!file) {
      throw new HttpError(400, "PDF file is required");
    }

    const document = await documentRepository.create({
      title: file.originalname,
      filePath: file.path
    });

    await ingestionQueue.add(
      "ingest-document",
      {
        documentId: document.id,
        filePath: file.path
      },
      {
        attempts: 5,
        removeOnComplete: true,
        backoff: {
          type: "exponential",
          delay: 1000
        }
      }
    );

    return document;
  }
};
