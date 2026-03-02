import cors from "cors";
import express from "express";
import pinoHttp from "pino-http";
import { logger } from "./lib/logger";
import { requestIdMiddleware } from "./middlewares/request-id.middleware";
import { notFoundMiddleware } from "./middlewares/not-found.middleware";
import { errorHandlerMiddleware } from "./middlewares/error-handler.middleware";
import { healthRouter } from "./routes/health.route";
import { uploadRouter } from "./routes/upload.route";
import { libraryRouter } from "./routes/library.route";
import { chatRouter } from "./routes/chat.route";
import { evalRouter } from "./routes/eval.route";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      customProps: (req) => ({
        requestId: req.requestId
      })
    })
  );

  app.use("/health", healthRouter);
  app.use("/upload", uploadRouter);
  app.use("/library", libraryRouter);
  app.use("/chat", chatRouter);
  app.use("/eval", evalRouter);

  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}
