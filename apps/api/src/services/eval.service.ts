import { evalRepository } from "../repositories/eval.repository";
import { evaluationQueue } from "../queues";
import { HttpError } from "../lib/http-error";

export const evalService = {
  async startRun(datasetId: string) {
    const datasets = await evalRepository.listDatasets();
    const dataset = datasets.find((item: (typeof datasets)[number]) => item.id === datasetId);
    if (!dataset) {
      throw new HttpError(404, "Eval dataset not found");
    }
    if (dataset._count.cases === 0) {
      throw new HttpError(400, "Eval dataset has no cases");
    }

    const run = await evalRepository.createRun(datasetId);
    await evaluationQueue.add(
      "run-evaluation",
      { evalRunId: run.id },
      {
        attempts: 3,
        removeOnComplete: true,
        backoff: {
          type: "exponential",
          delay: 1000
        }
      }
    );

    return run;
  }
};
