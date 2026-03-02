import fs from "node:fs/promises";
import path from "node:path";
import { HttpError } from "../lib/http-error";

const STORAGE_ROOT = path.resolve(process.cwd(), "..", "..", "storage");

export const fileStorageService = {
  async ensureStorageDir(): Promise<void> {
    await fs.mkdir(STORAGE_ROOT, { recursive: true });
  },

  getStorageRoot(): string {
    return STORAGE_ROOT;
  },

  resolveDocumentPath(filename: string): string {
    return path.join(STORAGE_ROOT, filename);
  },

  async assertFileExists(filePath: string): Promise<void> {
    try {
      await fs.access(filePath);
    } catch {
      throw new HttpError(404, "File not found");
    }
  }
};
