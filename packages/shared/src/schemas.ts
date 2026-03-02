import { z } from "zod";

export const uploadResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  status: z.enum(["UPLOADED", "PROCESSING", "INDEXED", "FAILED"]),
  createdAt: z.string()
});

export const chatRequestSchema = z.object({
  question: z.string().min(3).max(4000),
  topK: z.number().int().min(1).max(20).optional()
});

export const chatResponseSchema = z.object({
  answer: z.string(),
  citations: z.array(z.string().uuid())
});

export const runEvalRequestSchema = z.object({
  datasetId: z.string().uuid()
});

export const createEvalDatasetSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional()
});

export const createEvalCaseSchema = z.object({
  datasetId: z.string().uuid(),
  query: z.string().min(1).max(4000),
  expectedChunkIds: z.array(z.string().uuid()).min(1)
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatResponse = z.infer<typeof chatResponseSchema>;
export type RunEvalRequest = z.infer<typeof runEvalRequestSchema>;
