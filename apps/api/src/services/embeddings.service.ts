import { env } from "../config/env";
import { openai } from "../providers/openai";

export const embeddingsService = {
  async embedOne(input: string): Promise<number[]> {
    const response = await openai.embeddings.create({
      model: env.OPENAI_EMBED_MODEL,
      input
    });

    const vector = response.data[0]?.embedding;
    if (!vector) {
      throw new Error("OpenAI embeddings response returned no vectors");
    }
    return vector;
  }
};
