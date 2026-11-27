import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);
  const logger = new Logger("Worker");
  logger.log("Worker started — sheets.sync-row consumer ready");
  await new Promise<void>((resolve) => {
    const shutdown = (): void => {
      void app.close().then(() => resolve());
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  });
}

void bootstrap();
