import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);
  const logger = new Logger("Worker");
  logger.log("Worker bootstrapped (skeleton — queue wiring in slice 02)");
  // Keep process alive until SIGINT/SIGTERM (no product queue yet).
  await new Promise<void>((resolve) => {
    const shutdown = (): void => {
      void app.close().then(() => resolve());
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  });
}

void bootstrap();
