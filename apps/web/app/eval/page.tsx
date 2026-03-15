"use client";

import { useCallback, useEffect, useState } from "react";
import type { EvalDataset, EvalRun } from "../../lib/types";
import { getApiBaseUrl } from "../../lib/api";

const chartWidth = 720;
const chartHeight = 220;
const chartPadding = 28;

function formatScore(value: number | null): string {
  return value === null ? "-" : value.toFixed(3);
}

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleString() : "-";
}

function getStatusTone(status: EvalRun["status"]): string {
  switch (status) {
    case "COMPLETED":
      return "chip status-indexed";
    case "FAILED":
      return "chip status-failed";
    case "RUNNING":
      return "chip status-running";
    default:
      return "chip";
  }
}

function TrendChart({ runs }: { runs: EvalRun[] }) {
  const completedRuns = runs
    .filter((run) => run.status === "COMPLETED" && run.avgRecallAt5 !== null)
    .slice()
    .reverse();

  if (completedRuns.length === 0) {
    return <p className="code">Run an evaluation to generate the first Recall@5 trend line.</p>;
  }

  const denominator = Math.max(completedRuns.length - 1, 1);

  const points = completedRuns.map((run, index) => {
    const x = chartPadding + (index / denominator) * (chartWidth - chartPadding * 2);
    const y =
      chartHeight -
      chartPadding -
      (run.avgRecallAt5 ?? 0) * (chartHeight - chartPadding * 2);

    return { x, y, run };
  });

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <div className="chart-wrap">
      <svg
        className="chart"
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        role="img"
        aria-label="Average Recall at 5 over completed evaluation runs"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = chartHeight - chartPadding - tick * (chartHeight - chartPadding * 2);
          return (
            <g key={tick}>
              <line
                x1={chartPadding}
                x2={chartWidth - chartPadding}
                y1={y}
                y2={y}
                className="chart-guide"
              />
              <text x={8} y={y + 4} className="chart-axis-label">
                {tick.toFixed(2)}
              </text>
            </g>
          );
        })}
        <polyline points={line} fill="none" className="chart-line" />
        {points.map((point, index) => (
          <g key={point.run.id}>
            <circle cx={point.x} cy={point.y} r={5} className="chart-point" />
            <text
              x={point.x}
              y={chartHeight - 8}
              textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
              className="chart-axis-label"
            >
              {new Date(point.run.createdAt).toLocaleDateString()}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function DatasetBarChart({ runs }: { runs: EvalRun[] }) {
  const summaries = Object.values(
    runs.reduce<Record<string, { name: string; scores: number[] }>>((accumulator, run) => {
      const existingSummary = accumulator[run.dataset.id];
      const datasetSummary =
        existingSummary ??
        (accumulator[run.dataset.id] = {
          name: run.dataset.name,
          scores: []
        });

      if (run.status === "COMPLETED" && run.avgRecallAt5 !== null) {
        datasetSummary.scores.push(run.avgRecallAt5);
      }

      return accumulator;
    }, {})
  )
    .map((summary) => ({
      name: summary.name,
      average:
        summary.scores.length === 0
          ? null
          : summary.scores.reduce((sum, score) => sum + score, 0) / summary.scores.length
    }))
    .sort((left, right) => (right.average ?? -1) - (left.average ?? -1));

  if (summaries.length === 0) {
    return <p className="code">Datasets will appear here after you create them.</p>;
  }

  return (
    <div className="bar-list">
      {summaries.map((summary) => (
        <div key={summary.name} className="bar-row">
          <div>
            <p className="metric-label">{summary.name}</p>
            <p className="code">{formatScore(summary.average)} avg Recall@5</p>
          </div>
          <div className="bar-track" aria-hidden="true">
            <div
              className="bar-fill"
              style={{ width: `${Math.max((summary.average ?? 0) * 100, summary.average === null ? 6 : 0)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function EvalPage() {
  const [datasets, setDatasets] = useState<EvalDataset[]>([]);
  const [runs, setRuns] = useState<EvalRun[]>([]);
  const [datasetId, setDatasetId] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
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
    if (firstDataset) {
      setDatasetId((currentDatasetId) => currentDatasetId || firstDataset.id);
    }
  }, []);

  useEffect(() => {
    loadData().catch((loadError) => {
      setError(loadError instanceof Error ? loadError.message : "Failed to load eval data");
    });
  }, [loadData]);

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

  const selectedDataset = datasets.find((dataset) => dataset.id === datasetId) ?? null;
  const completedRuns = runs.filter(
    (run) => run.status === "COMPLETED" && run.avgRecallAt5 !== null
  );
  const latestCompletedRun = completedRuns[0] ?? null;
  const bestRun = completedRuns.reduce<EvalRun | null>((best, run) => {
    if (!best) {
      return run;
    }
    return (run.avgRecallAt5 ?? 0) > (best.avgRecallAt5 ?? 0) ? run : best;
  }, null);
  const completionRate =
    runs.length === 0
      ? null
      : runs.filter((run) => run.status === "COMPLETED").length / runs.length;

  return (
    <section className="stack">
      <div className="panel stack">
        <h1 className="title">Evaluation</h1>
        <p className="subtitle">
          Run retrieval evaluation, track Recall@5 over time, and compare dataset quality at a
          glance.
        </p>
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
        {selectedDataset ? (
          <p className="code">
            {selectedDataset.description ?? "No dataset description yet."} Cases:{" "}
            {selectedDataset._count.cases}
          </p>
        ) : null}
        {error ? <p className="code">{error}</p> : null}
      </div>

      <div className="stats-grid">
        <div className="panel stat-card">
          <p className="metric-label">Latest completed run</p>
          <p className="metric-value">{formatScore(latestCompletedRun?.avgRecallAt5 ?? null)}</p>
          <p className="code">{formatDate(latestCompletedRun?.completedAt ?? null)}</p>
        </div>
        <div className="panel stat-card">
          <p className="metric-label">Best Recall@5</p>
          <p className="metric-value">{formatScore(bestRun?.avgRecallAt5 ?? null)}</p>
          <p className="code">{bestRun ? bestRun.dataset.name : "No completed runs yet"}</p>
        </div>
        <div className="panel stat-card">
          <p className="metric-label">Run completion rate</p>
          <p className="metric-value">
            {completionRate === null ? "-" : `${Math.round(completionRate * 100)}%`}
          </p>
          <p className="code">{runs.length} total runs</p>
        </div>
      </div>

      <div className="chart-grid">
        <div className="panel stack">
          <div>
            <h2 className="title">Trend</h2>
            <p className="subtitle">Average Recall@5 across completed runs.</p>
          </div>
          <TrendChart runs={runs} />
        </div>
        <div className="panel stack">
          <div>
            <h2 className="title">Datasets</h2>
            <p className="subtitle">Average Recall@5 by dataset.</p>
          </div>
          <DatasetBarChart runs={runs} />
        </div>
      </div>

      <div className="panel">
        <h2 className="title">Eval Runs</h2>
        {runs.length === 0 ? (
          <p className="code">No runs yet. Create a dataset and launch your first evaluation.</p>
        ) : null}
        <table>
          <thead>
            <tr>
              <th>Run ID</th>
              <th>Dataset</th>
              <th>Status</th>
              <th>Average Recall@5</th>
              <th>Cases</th>
              <th>Created</th>
              <th>Completed</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id}>
                <td className="code">{run.id}</td>
                <td>{run.dataset.name}</td>
                <td>
                  <span className={getStatusTone(run.status)}>{run.status}</span>
                </td>
                <td>{formatScore(run.avgRecallAt5)}</td>
                <td>{run._count.results}</td>
                <td>{new Date(run.createdAt).toLocaleString()}</td>
                <td>{formatDate(run.completedAt)}</td>
              </tr>
            ))}
            {runs
              .filter((run) => run.status === "FAILED" && run.error)
              .map((run) => (
                <tr key={`${run.id}-error`}>
                  <td colSpan={7} className="code">
                    {run.id}: {run.error}
                  </td>
                </tr>
              ))}
            {runs.length === 0 ? (
              <tr>
                <td colSpan={7} className="code">
                  Waiting for evaluation runs.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
