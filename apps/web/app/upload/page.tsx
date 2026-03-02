"use client";

import { useState } from "react";
import { getApiBaseUrl } from "../../lib/api";

type UploadResult = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
};

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Select a PDF file first.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch(`${getApiBaseUrl()}/upload`, {
        method: "POST",
        body
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const payload = (await response.json()) as UploadResult;
      setResult(payload);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Upload failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="panel stack">
      <h1 className="title">Upload PDF</h1>
      <p className="subtitle">Upload a research paper PDF to start ingestion and indexing.</p>
      <form className="stack" onSubmit={onSubmit}>
        <input
          type="file"
          accept="application/pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <div className="row">
          <button type="submit" disabled={isSubmitting || !file}>
            {isSubmitting ? "Uploading..." : "Upload"}
          </button>
        </div>
      </form>
      {error ? <p className="code">{error}</p> : null}
      {result ? (
        <div className="panel">
          <p>
            <strong>Document:</strong> {result.title}
          </p>
          <p>
            <strong>Status:</strong> {result.status}
          </p>
          <p className="code">{result.id}</p>
        </div>
      ) : null}
    </section>
  );
}
