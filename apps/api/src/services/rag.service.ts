import {
  DEFAULT_TOP_K_CONTEXT,
  DEFAULT_TOP_K_RETRIEVAL,
  PROMPT_VERSION
} from "@paperpilot/shared";
import { env } from "../config/env";
import { chunkRepository } from "../repositories/chunk.repository";
import type { RetrievedChunk } from "../repositories/chunk.repository";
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

function normalizeForMatch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function buildContext(question: string, semanticResults: RetrievedChunk[], keywordResults: RetrievedChunk[]) {
  const questionText = normalizeForMatch(question);
  const fused = new Map<
    string,
    {
      chunk: RetrievedChunk;
      fusedScore: number;
      semanticRank?: number;
      keywordRank?: number;
      titleBoost: number;
    }
  >();

  const upsert = (
    chunk: RetrievedChunk,
    source: "semantic" | "keyword",
    rank: number
  ) => {
    const current = fused.get(chunk.id) ?? {
      chunk,
      fusedScore: 0,
      titleBoost: questionText.includes(normalizeForMatch(chunk.documentTitle)) ? 0.35 : 0
    };

    current.chunk = chunk;
    current.fusedScore += 1 / (rank + 1);
    if (source === "semantic") {
      current.semanticRank = rank;
    } else {
      current.keywordRank = rank;
    }
    fused.set(chunk.id, current);
  };

  semanticResults.forEach((chunk, index) => upsert(chunk, "semantic", index));
  keywordResults.forEach((chunk, index) => upsert(chunk, "keyword", index));

  return [...fused.values()]
    .sort((left, right) => {
      const leftScore = left.fusedScore + left.titleBoost;
      const rightScore = right.fusedScore + right.titleBoost;
      if (rightScore !== leftScore) {
        return rightScore - leftScore;
      }
      return right.chunk.score - left.chunk.score;
    })
    .slice(0, DEFAULT_TOP_K_CONTEXT)
    .map(({ chunk }) => chunk);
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

    const contextChunks = buildContext(question, semanticResults, keywordResults);

    const context = contextChunks
      .map(
        (chunk) =>
          `[chunk:${chunk.id}] [document:${chunk.documentTitle}] [section:${chunk.chunkIndex}] ${chunk.content}`
      )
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
