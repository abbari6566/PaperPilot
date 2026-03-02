"use client";

import { useEffect, useState } from "react";
import type { EvalDataset, EvalRun } from "../../lib/types";
import { getApiBaseUrl } from "../../lib/api";

export default function EvalPage() {
  const [datasets, setDatasets] = useState<EvalDataset[]>([]);
  const [runs, setRuns] = useState<EvalRun[]>([]);
  const [datasetId, setDatasetId] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    const [datasetsResponse, runsResponse] = await Promise.all([
      fetch(`${getApiBaseUrl()}/eval/datasets`, { cache: "no-store" }),
      fetch(`${getApiBaseUrl()}/eval/runs`, { cache: "no-store" })
    ]);

    if (!datasetsResponse.ok || !runsResponse.ok) {
      throw new Error("Failed to fetch eval data");
    }

    const datasetPayload = (await datasetsResponse.json()) as EvalDataset[];
    const runPayload = (await runsResponse.json()) as EvalRun[];

    setDatasets(datasetPayload);
    setRuns(runPayload);
    const firstDataset = datasetPayload[0];
    if (!datasetId && firstDataset) {
      setDatasetId(firstDataset.id);
    }
  }

  useEffect(() => {
    loadData().catch((loadError) => {
      setError(loadError instanceof Error ? loadError.message : "Failed to load eval data");
    });
  }, []);

  async function runEvaluation() {
    if (!datasetId) {
      setError("Select a dataset first.");
      return;
    }

    setIsRunning(true);
    setError(null);
    try {
      const response = await fetch(`${getApiBaseUrl()}/eval/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ datasetId })
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      await loadData();
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "Failed to start eval run");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <section className="stack">
      <div className="panel stack">
        <h1 className="title">Evaluation</h1>
        <p className="subtitle">Run retrieval-only evaluation and track average Recall@5.</p>
        <div className="row">
          <select value={datasetId} onChange={(event) => setDatasetId(event.target.value)}>
            <option value="">Select dataset</option>
            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.name} ({dataset._count.cases} cases)
              </option>
            ))}
          </select>
          <button type="button" disabled={!datasetId || isRunning} onClick={runEvaluation}>
            {isRunning ? "Running..." : "Run Eval"}
          </button>
        </div>
        {error ? <p className="code">{error}</p> : null}
      </div>

      <div className="panel">
        <h2 className="title">Eval Runs</h2>
        <table>
          <thead>
            <tr>
              <th>Run ID</th>
              <th>Dataset</th>
              <th>Status</th>
              <th>Average Recall@5</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id}>
                <td className="code">{run.id}</td>
                <td>{run.dataset.name}</td>
                <td>{run.status}</td>
                <td>{run.avgRecallAt5 === null ? "-" : run.avgRecallAt5.toFixed(3)}</td>
                <td>{new Date(run.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
