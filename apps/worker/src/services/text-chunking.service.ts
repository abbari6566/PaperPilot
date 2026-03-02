import { CHUNK_OVERLAP_TOKENS, CHUNK_SIZE_TOKENS } from "@paperpilot/shared";

function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function estimateTokens(text: string): number {
  return Math.ceil(text.split(/\s+/).length * 1.3);
}

type ChunkRecord = {
  chunkIndex: number;
  content: string;
};

export function chunkText(rawText: string): ChunkRecord[] {
  const clean = normalizeText(rawText);
  if (!clean) {
    return [];
  }

  const words = clean.split(" ");
  const chunks: ChunkRecord[] = [];
  let chunkIndex = 0;
  let start = 0;

  while (start < words.length) {
    let end = Math.min(words.length, start + CHUNK_SIZE_TOKENS);
    let window = words.slice(start, end).join(" ");

    while (estimateTokens(window) > CHUNK_SIZE_TOKENS && end > start + 50) {
      end -= 20;
      window = words.slice(start, end).join(" ");
    }

    chunks.push({
      chunkIndex,
      content: window
    });

    chunkIndex += 1;
    if (end >= words.length) {
      break;
    }
    start = Math.max(end - CHUNK_OVERLAP_TOKENS, start + 1);
  }

  return chunks;
}
