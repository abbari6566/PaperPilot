import path from "node:path";
import { randomUUID } from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { fileStorageService } from "../services/file-storage.service";
import { ingestionService } from "../services/ingestion.service";
import { HttpError } from "../lib/http-error";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, fileStorageService.getStorageRoot());
  },
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname) || ".pdf";
    cb(null, `${randomUUID()}${extension}`);
  }
});

const uploader = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      cb(new HttpError(400, "Only PDF files are accepted"));
      return;
    }
    cb(null, true);
  }
});

export const uploadRouter = Router();

uploadRouter.post("/", uploader.single("file"), async (req, res, next) => {
  try {
    const document = await ingestionService.createDocumentAndQueue(req.file!);
    res.status(201).json({
      id: document.id,
      title: document.title,
      status: document.status,
      createdAt: document.createdAt.toISOString()
    });
  } catch (error) {
    next(error);
  }
});
