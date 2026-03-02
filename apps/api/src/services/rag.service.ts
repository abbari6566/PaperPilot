import {
  DEFAULT_TOP_K_CONTEXT,
  DEFAULT_TOP_K_RETRIEVAL,
  PROMPT_VERSION
} from "@paperpilot/shared";
import { env } from "../config/env";
import { chunkRepository } from "../repositories/chunk.repository";
import { queryLogRepository } from "../repositories/query-log.repository";
import { responseLogRepository } from "../repositories/response-log.repository";
import { embeddingsService } from "./embeddings.service";
import { chatService } from "./chat.service";

function extractCitations(answer: string): string[] {
  const regex = /\[chunk:([0-9a-f-]{36})\]/gi;
  const citations = new Set<string>();
  for (const match of answer.matchAll(regex)) {
    if (match[1]) {
      citations.add(match[1]);
    }
  }
  return [...citations];
}

export const ragService = {
  async ask(question: string, topK?: number) {
    const startedAt = Date.now();
    const queryLog = await queryLogRepository.create(question);
    const queryEmbedding = await embeddingsService.embedOne(question);
    const retrievalCount = topK ?? DEFAULT_TOP_K_RETRIEVAL;
    const [semanticResults, keywordResults] = await Promise.all([
      chunkRepository.searchByEmbedding(queryEmbedding, retrievalCount),
      chunkRepository.searchByKeywords(question, retrievalCount)
    ]);

    const merged = new Map<string, (typeof semanticResults)[number]>();
    for (const chunk of semanticResults) {
      merged.set(chunk.id, chunk);
    }
    for (const chunk of keywordResults) {
      if (!merged.has(chunk.id)) {
        merged.set(chunk.id, chunk);
      }
    }

    const contextChunks = [...merged.values()].slice(0, DEFAULT_TOP_K_CONTEXT);

    const context = contextChunks
      .map((chunk) => `[chunk:${chunk.id}] ${chunk.content}`)
      .join("\n\n");

    const answer = await chatService.answerWithContext({
      question,
      context
    });

    const citations = extractCitations(answer).filter((id) =>
      contextChunks.some((chunk) => chunk.id === id)
    );

    const latencyMs = Date.now() - startedAt;
    await responseLogRepository.create({
      queryLogId: queryLog.id,
      answer,
      citedChunkIds: citations,
      latencyMs,
      modelVersion: env.OPENAI_MODEL,
      promptVersion: PROMPT_VERSION
    });

    return {
      answer,
      citations
    };
  }
};
