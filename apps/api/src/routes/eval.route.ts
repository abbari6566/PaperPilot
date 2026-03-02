import { Router } from "express";
import {
  createEvalCaseSchema,
  createEvalDatasetSchema,
  runEvalRequestSchema
} from "@paperpilot/shared";
import { evalRepository } from "../repositories/eval.repository";
import { evalService } from "../services/eval.service";
import { validate } from "../middlewares/validate";

export const evalRouter = Router();

evalRouter.get("/datasets", async (_req, res, next) => {
  try {
    const datasets = await evalRepository.listDatasets();
    res.json(datasets);
  } catch (error) {
    next(error);
  }
});

evalRouter.post(
  "/datasets",
  validate(createEvalDatasetSchema),
  async (req, res, next) => {
    try {
      const dataset = await evalRepository.createDataset(req.body.name, req.body.description);
      res.status(201).json(dataset);
    } catch (error) {
      next(error);
    }
  }
);

evalRouter.post("/cases", validate(createEvalCaseSchema), async (req, res, next) => {
  try {
    const evalCase = await evalRepository.createCase(
      req.body.datasetId,
      req.body.query,
      req.body.expectedChunkIds
    );
    res.status(201).json(evalCase);
  } catch (error) {
    next(error);
  }
});

evalRouter.get("/runs", async (_req, res, next) => {
  try {
    const runs = await evalRepository.listRuns();
    res.json(runs);
  } catch (error) {
    next(error);
  }
});

evalRouter.post("/run", validate(runEvalRequestSchema), async (req, res, next) => {
  try {
    const run = await evalService.startRun(req.body.datasetId);
    res.status(202).json(run);
  } catch (error) {
    next(error);
  }
});
