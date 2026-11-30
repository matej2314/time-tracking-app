import {
  Catch,
  type ArgumentsHost,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";
import { isErrorEnvelope, type ErrorEnvelope } from "./error-envelope";

@Catch()
export class HttpEnvelopeFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const envelope = toEnvelope(status, body);
      res.status(status).json(envelope);
      return;
    }

    const fallback: ErrorEnvelope = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "Internal server error",
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(fallback);
  }
}

function toEnvelope(status: number, body: string | object): ErrorEnvelope {
  if (typeof body === "string") {
    return { statusCode: status, message: body };
  }
  if (isErrorEnvelope(body)) {
    return {
      statusCode: body.statusCode,
      message: body.message,
      ...(body.code !== undefined ? { code: body.code } : {}),
    };
  }
  const record = body as Record<string, unknown>;
  const message = normalizeMessage(record.message) ?? "Error";
  const code = typeof record.code === "string" ? record.code : undefined;
  return {
    statusCode: status,
    message,
    ...(code !== undefined ? { code } : {}),
  };
}

function normalizeMessage(message: unknown): string | undefined {
  if (typeof message === "string") {
    return message;
  }
  if (Array.isArray(message) && message.every((m) => typeof m === "string")) {
    return message.join("; ");
  }
  return undefined;
}
