import { env } from "../config/env";
import { openai } from "../providers/openai";

export const embeddingsService = {
  async embedBatch(inputs: string[]): Promise<number[][]> {
    if (inputs.length === 0) {
      return [];
    }

    const response = await openai.embeddings.create({
      model: env.OPENAI_EMBED_MODEL,
      input: inputs
    });

    return response.data.map((item) => item.embedding);
  },

  async embedOne(input: string): Promise<number[]> {
    const embeddings = await this.embedBatch([input]);
    const vector = embeddings[0];
    if (!vector) {
      throw new Error("OpenAI embeddings response returned no vectors");
    }
    return vector;
  }
};
