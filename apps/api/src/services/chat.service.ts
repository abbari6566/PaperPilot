import { env } from "../config/env";
import { openai } from "../providers/openai";

type ChatArgs = {
  question: string;
  context: string;
};

export const chatService = {
  async answerWithContext(args: ChatArgs): Promise<string> {
    const response = await openai.chat.completions.create({
      model: env.OPENAI_MODEL,
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "You are a grounded research assistant. Answer only with the provided context. Cite chunk IDs inline like [chunk:<uuid>]. If context is insufficient, respond exactly: I don't know."
        },
        {
          role: "user",
          content: `Question:\n${args.question}\n\nContext:\n${args.context}`
        }
      ]
    });

    return response.choices[0]?.message?.content?.trim() ?? "I don't know.";
  }
};
