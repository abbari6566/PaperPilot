"use client";

import { useState } from "react";
import type { ChatResponse } from "../lib/types";
import { getApiBaseUrl } from "../lib/api";

export default function HomePage() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<ChatResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${getApiBaseUrl()}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const payload = (await response.json()) as ChatResponse;
      setResult(payload);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to submit chat query",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="stack">
      <div className="panel">
        <h1 className="title">Hi, I&apos;m PaperPilot, what can I answer today?</h1>
        <p className="subtitle">
          Ask a question against indexed research papers. The answer includes
          chunk citations.
        </p>
        <form className="stack" onSubmit={onSubmit}>
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="What does the paper conclude about retrieval quality?"
            required
          />
          <div className="row">
            <button
              disabled={isLoading || question.trim().length < 3}
              type="submit"
            >
              {isLoading ? "Asking..." : "Ask"}
            </button>
          </div>
        </form>
      </div>

      {error ? (
        <div className="panel">
          <strong>Error</strong>
          <p className="code">{error}</p>
        </div>
      ) : null}

      {result ? (
        <div className="panel stack">
          <div>
            <h2 className="title">Answer</h2>
            <p>{result.answer}</p>
          </div>
          <div>
            <h3 className="subtitle">Citations</h3>
            {result.citations.length === 0 ? (
              <p className="code">No citations returned.</p>
            ) : (
              <ul className="stack">
                {result.citations.map((citation) => (
                  <li key={citation} className="code">
                    {citation}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
