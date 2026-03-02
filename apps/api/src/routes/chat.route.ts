import { Router } from "express";
import { chatRequestSchema } from "@paperpilot/shared";
import { validate } from "../middlewares/validate";
import { ragService } from "../services/rag.service";

export const chatRouter = Router();

chatRouter.post("/", validate(chatRequestSchema), async (req, res, next) => {
  try {
    const result = await ragService.ask(req.body.question, req.body.topK);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
