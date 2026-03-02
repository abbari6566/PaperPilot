import { DocumentStatus, type Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const documentRepository = {
  create(data: Prisma.DocumentCreateInput) {
    return prisma.document.create({ data });
  },

  list() {
    return prisma.document.findMany({
      orderBy: { createdAt: "desc" }
    });
  },

  updateStatus(id: string, status: DocumentStatus, error?: string) {
    return prisma.document.update({
      where: { id },
      data: {
        status,
        error: error ?? null,
        indexedAt: status === DocumentStatus.INDEXED ? new Date() : null
      }
    });
  }
};
