export type ChatResponse = {
  answer: string;
  citations: string[];
};

export type DocumentRecord = {
  id: string;
  title: string;
  status: "UPLOADED" | "PROCESSING" | "INDEXED" | "FAILED";
  createdAt: string;
  indexedAt: string | null;
  error: string | null;
};

export type EvalDataset = {
  id: string;
  name: string;
  description: string | null;
  _count: { cases: number };
};

export type EvalRun = {
  id: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  avgRecallAt5: number | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  error: string | null;
  dataset: { id: string; name: string };
  _count: { results: number };
};
