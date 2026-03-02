import { Router } from "express";
import { documentRepository } from "../repositories/document.repository";

export const libraryRouter = Router();

libraryRouter.get("/", async (_req, res, next) => {
  try {
    const documents = await documentRepository.list();
    res.json(
      documents.map((doc: (typeof documents)[number]) => ({
        id: doc.id,
        title: doc.title,
        status: doc.status,
        createdAt: doc.createdAt,
        indexedAt: doc.indexedAt,
        error: doc.error
      }))
    );
  } catch (error) {
    next(error);
  }
});
