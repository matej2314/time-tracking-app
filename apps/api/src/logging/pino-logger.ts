import type { LoggerService } from "@nestjs/common";
import pino from "pino";

/** Minimal Nest LoggerService backed by pino (D-12). */
export class PinoLogger implements LoggerService {
  private readonly logger = pino({
    level: process.env.LOG_LEVEL ?? "info",
  });

  log(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.info({ context: optionalParams[0] }, String(message));
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.error(
      { context: optionalParams[1], err: optionalParams[0] },
      String(message),
    );
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.warn({ context: optionalParams[0] }, String(message));
  }

  debug?(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.debug({ context: optionalParams[0] }, String(message));
  }

  verbose?(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.trace({ context: optionalParams[0] }, String(message));
  }
}
