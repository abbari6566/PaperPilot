import { apiFetch } from "../../lib/api";
import type { DocumentRecord } from "../../lib/types";

function statusClass(status: string): string {
  if (status === "INDEXED") {
    return "chip status-indexed";
  }
  return "chip";
}

export default async function LibraryPage() {
  let documents: DocumentRecord[] = [];
  let errorMessage: string | null = null;

  try {
    documents = await apiFetch<DocumentRecord[]>("/library");
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Failed to load library data";
  }

  return (
    <section className="panel stack">
      <h1 className="title">Library</h1>
      <p className="subtitle">Current document ingestion and indexing status.</p>
      {errorMessage ? (
        <div className="panel stack">
          <p>
            Could not load library from API. Make sure the API is running on
            <span className="code"> http://localhost:4000</span>.
          </p>
          <p className="code">{errorMessage}</p>
        </div>
      ) : null}
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Created</th>
            <th>Indexed</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc) => (
            <tr key={doc.id}>
              <td>{doc.title}</td>
              <td>
                <span className={statusClass(doc.status)}>{doc.status}</span>
              </td>
              <td>{new Date(doc.createdAt).toLocaleString()}</td>
              <td>{doc.indexedAt ? new Date(doc.indexedAt).toLocaleString() : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
