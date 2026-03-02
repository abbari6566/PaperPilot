import { env } from "./config/env";
import { logger } from "./lib/logger";
import { createApp } from "./app";
import { fileStorageService } from "./services/file-storage.service";

async function bootstrap(): Promise<void> {
  await fileStorageService.ensureStorageDir();
  const app = createApp();
  app.listen(env.API_PORT, () => {
    logger.info({ port: env.API_PORT }, "PaperPilot API started");
  });
}

bootstrap().catch((error: unknown) => {
  logger.error({ err: error }, "PaperPilot API failed to start");
  process.exit(1);
});
