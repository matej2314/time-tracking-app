import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { PinoLogger } from "./logging/pino-logger";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: new PinoLogger(),
  });
  const port = Number(process.env.PORT ?? 3002);
  await app.listen(port);
}

void bootstrap();
