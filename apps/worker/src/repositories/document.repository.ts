import { DocumentStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const documentRepository = {
  updateStatus(documentId: string, status: DocumentStatus, error?: string) {
    return prisma.document.update({
      where: { id: documentId },
      data: {
        status,
        error: error ?? null,
        indexedAt: status === DocumentStatus.INDEXED ? new Date() : null
      }
    });
  }
};
